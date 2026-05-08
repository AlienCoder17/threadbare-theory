from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import secrets
import httpx
import bcrypt
import jwt as pyjwt
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone, timedelta
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
except ModuleNotFoundError:
    LlmChat = None
    UserMessage = None

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = "HS256"
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
ADMIN_EMAILS = {e.strip().lower() for e in os.environ.get("ADMIN_EMAILS", "").split(",") if e.strip()}
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
COOKIE_SAMESITE = os.environ.get("COOKIE_SAMESITE", "lax").lower()

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


async def _dedupe_collection_by_field(collection_name: str, field_name: str) -> int:
    """
    Remove duplicate documents by keeping the oldest document per field value.
    Returns number of removed documents.
    """
    pipeline = [
        {"$sort": {"created_at": 1, "_id": 1}},
        {
            "$group": {
                "_id": f"${field_name}",
                "ids": {"$push": "$_id"},
                "count": {"$sum": 1},
            }
        },
        {"$match": {"count": {"$gt": 1}, "_id": {"$ne": None}}},
    ]

    duplicates = await db[collection_name].aggregate(pipeline).to_list(1000)
    ids_to_delete = []
    for item in duplicates:
        # Keep first (oldest), remove the rest.
        ids_to_delete.extend(item["ids"][1:])

    if ids_to_delete:
        result = await db[collection_name].delete_many({"_id": {"$in": ids_to_delete}})
        return result.deleted_count
    return 0


async def _prepare_db_constraints() -> None:
    removed_products = await _dedupe_collection_by_field("products", "product_id")
    removed_outfits = await _dedupe_collection_by_field("outfits", "outfit_id")

    if removed_products or removed_outfits:
        logger.info(
            "Removed duplicates: products=%s outfits=%s",
            removed_products,
            removed_outfits,
        )

    # Prevent future duplicates.
    await db.products.create_index("product_id", unique=True)
    await db.outfits.create_index("outfit_id", unique=True)

# ── Pydantic Models ──

class UserCreate(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class SessionRequest(BaseModel):
    session_id: str

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str
    subcategory: Optional[str] = None
    image_url: str
    images: List[str] = []
    sizes: List[str] = []
    colors: List[str] = []
    in_stock: bool = True
    featured: bool = False

class CartItem(BaseModel):
    product_id: str
    quantity: int = 1
    size: Optional[str] = None
    color: Optional[str] = None

class CartItemUpdate(BaseModel):
    quantity: int

class ChatMessage(BaseModel):
    message: str
    session_id: str


class ProductUpdate(ProductCreate):
    pass

# ── Auth Helpers ──

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_jwt(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def is_admin_email(email: str) -> bool:
    return email.lower() in ADMIN_EMAILS


async def create_user_session(user_id: str) -> str:
    session_token = secrets.token_urlsafe(48)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return session_token


def set_session_cookie(response: Response, session_token: str) -> None:
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        path="/",
        max_age=7 * 24 * 60 * 60,
    )

async def get_current_user(request: Request) -> Optional[dict]:
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session:
            expires_at = session["expires_at"]
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                if user:
                    return user

    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0})
            if user:
                return user
        except (pyjwt.ExpiredSignatureError, pyjwt.InvalidTokenError):
            pass
        # Fallback: treat as session token
        session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
        if session:
            expires_at = session["expires_at"]
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                if user:
                    return user
    return None

async def require_user(request: Request) -> dict:
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


async def require_admin(request: Request) -> dict:
    user = await require_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ── Auth Routes ──

@api_router.post("/auth/register")
async def register(data: UserCreate, response: Response):
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    await db.users.insert_one({
        "user_id": user_id, "email": data.email, "name": data.name,
        "password_hash": hash_password(data.password), "picture": None,
        "auth_type": "jwt",
        "role": "admin" if is_admin_email(data.email) else "customer",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    token = create_jwt(user_id, data.email)
    session_token = await create_user_session(user_id)
    set_session_cookie(response, session_token)
    return {"token": token, "user": {"user_id": user_id, "email": data.email, "name": data.name, "picture": None, "role": "admin" if is_admin_email(data.email) else "customer"}}

@api_router.post("/auth/login")
async def login(data: UserLogin, response: Response):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_jwt(user["user_id"], user["email"])
    session_token = await create_user_session(user["user_id"])
    set_session_cookie(response, session_token)
    return {"token": token, "user": {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture"), "role": user.get("role", "customer")}}

@api_router.post("/auth/session")
async def process_session(data: SessionRequest, response: Response):
    async with httpx.AsyncClient() as http_client:
        resp = await http_client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": data.session_id}
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        session_data = resp.json()

    email = session_data["email"]
    name = session_data["name"]
    picture = session_data.get("picture", "")
    session_token = session_data["session_token"]

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one({"email": email}, {"$set": {"name": name, "picture": picture, "role": "admin" if is_admin_email(email) else existing.get("role", "customer")}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id, "email": email, "name": name, "picture": picture,
            "auth_type": "google", "role": "admin" if is_admin_email(email) else "customer", "created_at": datetime.now(timezone.utc).isoformat()
        })

    await db.user_sessions.insert_one({
        "user_id": user_id, "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    set_session_cookie(response, session_token)
    return {"user": {"user_id": user_id, "email": email, "name": name, "picture": picture, "role": "admin" if is_admin_email(email) else "customer"}}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture"), "role": user.get("role", "customer")}

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/", samesite=COOKIE_SAMESITE, secure=COOKIE_SECURE)
    return {"message": "Logged out"}

# ── Product Routes ──

@api_router.get("/products")
async def get_products(category: Optional[str] = None, featured: Optional[bool] = None, search: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    products = await db.products.find(query, {"_id": 0}).to_list(100)
    return products

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"product_id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@api_router.post("/products")
async def create_product(product: ProductCreate, request: Request):
    await require_admin(request)
    product_id = f"prod_{uuid.uuid4().hex[:12]}"
    doc = product.model_dump()
    doc["product_id"] = product_id
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/products/{product_id}")
async def update_product(product_id: str, product: ProductUpdate, request: Request):
    await require_admin(request)
    result = await db.products.update_one({"product_id": product_id}, {"$set": product.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    updated = await db.products.find_one({"product_id": product_id}, {"_id": 0})
    return updated

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, request: Request):
    await require_admin(request)
    result = await db.products.delete_one({"product_id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# ── Cart Routes ──

@api_router.get("/cart")
async def get_cart(request: Request):
    user = await get_current_user(request)
    if not user:
        return {"items": [], "total": 0}
    cart = await db.carts.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not cart:
        return {"items": [], "total": 0}
    total = 0
    enriched_items = []
    for item in cart.get("items", []):
        product = await db.products.find_one({"product_id": item["product_id"]}, {"_id": 0})
        if product:
            item["product"] = product
            total += product["price"] * item["quantity"]
            enriched_items.append(item)
    return {"items": enriched_items, "total": round(total, 2)}

@api_router.post("/cart/add")
async def add_to_cart(item: CartItem, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Login to add items to cart")
    user_id = user["user_id"]
    cart = await db.carts.find_one({"user_id": user_id})
    if not cart:
        await db.carts.insert_one({"user_id": user_id, "items": [item.model_dump()], "updated_at": datetime.now(timezone.utc).isoformat()})
    else:
        items = cart.get("items", [])
        found = False
        for ex in items:
            if ex["product_id"] == item.product_id and ex.get("size") == item.size and ex.get("color") == item.color:
                ex["quantity"] += item.quantity
                found = True
                break
        if not found:
            items.append(item.model_dump())
        await db.carts.update_one({"user_id": user_id}, {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}})
    return {"message": "Item added to cart"}

@api_router.put("/cart/update/{product_id}")
async def update_cart_item(product_id: str, update: CartItemUpdate, request: Request):
    user = await require_user(request)
    cart = await db.carts.find_one({"user_id": user["user_id"]})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    items = [i for i in cart.get("items", []) if not (i["product_id"] == product_id and update.quantity <= 0)]
    for item in items:
        if item["product_id"] == product_id:
            item["quantity"] = update.quantity
    await db.carts.update_one({"user_id": user["user_id"]}, {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}})
    return {"message": "Cart updated"}

@api_router.delete("/cart/remove/{product_id}")
async def remove_from_cart(product_id: str, request: Request):
    user = await require_user(request)
    await db.carts.update_one({"user_id": user["user_id"]}, {"$pull": {"items": {"product_id": product_id}}})
    return {"message": "Item removed"}

@api_router.delete("/cart/clear")
async def clear_cart(request: Request):
    user = await require_user(request)
    await db.carts.update_one({"user_id": user["user_id"]}, {"$set": {"items": [], "updated_at": datetime.now(timezone.utc).isoformat()}})
    return {"message": "Cart cleared"}

# ── Chat Routes ──

@api_router.post("/chat/message")
async def send_chat_message(data: ChatMessage):
    await db.chat_messages.insert_one({
        "message_id": f"msg_{uuid.uuid4().hex[:12]}", "session_id": data.session_id,
        "role": "user", "content": data.message, "created_at": datetime.now(timezone.utc).isoformat()
    })
    if LlmChat is None or UserMessage is None:
        return {
            "response": "Chat is disabled in local dev (missing 'emergentintegrations').",
            "message_id": "disabled",
        }
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY, session_id=data.session_id,
            system_message="You are 'Style AI', the personal fashion assistant for Threadbare Theory, a luxury fashion brand. Help customers with outfit advice, style recommendations, size guides, and product questions. Be concise, elegant, and knowledgeable about fashion. Keep responses under 3 sentences unless asked for detail."
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        response_text = await chat.send_message(UserMessage(text=data.message))
        msg_id = f"msg_{uuid.uuid4().hex[:12]}"
        await db.chat_messages.insert_one({
            "message_id": msg_id, "session_id": data.session_id,
            "role": "assistant", "content": response_text, "created_at": datetime.now(timezone.utc).isoformat()
        })
        return {"response": response_text, "message_id": msg_id}
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return {"response": "I'm momentarily unavailable. Please browse our collections or try again shortly.", "message_id": "error"}

@api_router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str):
    messages = await db.chat_messages.find({"session_id": session_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    return messages

# ── Outfit Routes ──

@api_router.get("/outfits")
async def get_outfits():
    outfits = await db.outfits.find({}, {"_id": 0}).to_list(20)
    return outfits

@api_router.get("/outfits/{outfit_id}")
async def get_outfit(outfit_id: str):
    outfit = await db.outfits.find_one({"outfit_id": outfit_id}, {"_id": 0})
    if not outfit:
        raise HTTPException(status_code=404, detail="Outfit not found")
    # Enrich with product data
    base_products = []
    for pid in outfit.get("base_items", []):
        p = await db.products.find_one({"product_id": pid}, {"_id": 0})
        if p:
            base_products.append(p)
    accessory_products = []
    for pid in outfit.get("accessory_options", []):
        p = await db.products.find_one({"product_id": pid}, {"_id": 0})
        if p:
            accessory_products.append(p)
    outfit["base_products"] = base_products
    outfit["accessory_products"] = accessory_products
    return outfit

# ── Seed Data ──

@api_router.post("/seed")
async def seed_data():
    # Idempotent seed: upsert by stable IDs to avoid duplicates across runs
    existing_count = await db.products.count_documents({})
    if existing_count > 0:
        return {"message": "Data already seeded", "product_count": existing_count}

    products = [
        {"product_id": "prod_men_001", "name": "Classic Black Blazer", "description": "Impeccably tailored blazer in pure black wool. Sharp shoulders and a slim silhouette.", "price": 289.00, "category": "men", "subcategory": "outerwear", "image_url": "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=600&h=800&fit=crop", "sizes": ["S","M","L","XL"], "colors": ["Black"], "in_stock": True, "featured": True},
        {"product_id": "prod_men_002", "name": "Tailored Charcoal Trousers", "description": "Precision-cut trousers in charcoal grey. A foundation for any refined look.", "price": 189.00, "category": "men", "subcategory": "bottoms", "image_url": "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&h=800&fit=crop", "sizes": ["S","M","L","XL"], "colors": ["Charcoal"], "in_stock": True, "featured": False},
        {"product_id": "prod_men_003", "name": "Midnight Silk Shirt", "description": "Luxurious silk shirt in deep midnight blue. Fluid drape and subtle sheen.", "price": 159.00, "category": "men", "subcategory": "tops", "image_url": "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&h=800&fit=crop", "sizes": ["S","M","L","XL"], "colors": ["Midnight"], "in_stock": True, "featured": False},
        {"product_id": "prod_men_004", "name": "Dark Denim Jacket", "description": "Raw selvedge denim in washed black. Rugged meets refined.", "price": 219.00, "category": "men", "subcategory": "outerwear", "image_url": "https://images.pexels.com/photos/11392/pexels-photo-11392.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop", "sizes": ["S","M","L","XL"], "colors": ["Black"], "in_stock": True, "featured": True},
        {"product_id": "prod_women_001", "name": "Oversized Linen Blazer", "description": "Effortlessly chic oversized blazer in natural linen. Power dressing redefined.", "price": 329.00, "category": "women", "subcategory": "outerwear", "image_url": "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=600&h=800&fit=crop", "sizes": ["XS","S","M","L"], "colors": ["Cream","Black"], "in_stock": True, "featured": True},
        {"product_id": "prod_women_002", "name": "Gold Thread Evening Dress", "description": "Sculptural evening dress with delicate gold thread detailing. Red carpet ready.", "price": 489.00, "category": "women", "subcategory": "dresses", "image_url": "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&h=800&fit=crop", "sizes": ["XS","S","M","L"], "colors": ["Black/Gold"], "in_stock": True, "featured": True},
        {"product_id": "prod_women_003", "name": "Silk Palazzo Pants", "description": "Wide-leg palazzo pants in flowing silk. Movement and drama in every step.", "price": 269.00, "category": "women", "subcategory": "bottoms", "image_url": "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&h=800&fit=crop", "sizes": ["XS","S","M","L"], "colors": ["Ivory"], "in_stock": True, "featured": False},
        {"product_id": "prod_women_004", "name": "Structured Wool Coat", "description": "Architectural wool coat with clean lines. The ultimate outer layer.", "price": 399.00, "category": "women", "subcategory": "outerwear", "image_url": "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=600&h=800&fit=crop", "sizes": ["XS","S","M","L"], "colors": ["Camel","Black"], "in_stock": True, "featured": False},
        {"product_id": "prod_acc_001", "name": "Gold Minimalist Ring", "description": "18k gold-plated ring with a clean geometric form. Quiet luxury at its finest.", "price": 129.00, "category": "accessories", "subcategory": "jewelry", "image_url": "https://images.unsplash.com/photo-1702721024359-fddf593fef3f?w=600&h=800&fit=crop", "sizes": ["6","7","8","9"], "colors": ["Gold"], "in_stock": True, "featured": True},
        {"product_id": "prod_acc_002", "name": "Leather Card Wallet", "description": "Slim card wallet in full-grain leather. Essential and elegant.", "price": 89.00, "category": "accessories", "subcategory": "bags", "image_url": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&h=600&fit=crop", "sizes": [], "colors": ["Black","Tan"], "in_stock": True, "featured": False},
        {"product_id": "prod_acc_003", "name": "Beaded Statement Bracelet", "description": "Hand-strung beaded bracelet with onyx and silver accents.", "price": 159.00, "category": "accessories", "subcategory": "jewelry", "image_url": "https://images.unsplash.com/photo-1619525673983-81151d6cc193?w=600&h=800&fit=crop", "sizes": [], "colors": ["Black/Silver"], "in_stock": True, "featured": True},
        {"product_id": "prod_acc_004", "name": "Chronograph Watch", "description": "Precision timepiece with matte black dial and leather strap.", "price": 349.00, "category": "accessories", "subcategory": "watches", "image_url": "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&h=800&fit=crop", "sizes": [], "colors": ["Black"], "in_stock": True, "featured": False},
        {"product_id": "prod_shoes_001", "name": "Polished Leather Oxfords", "description": "Hand-polished calfskin oxfords. The foundation of every gentleman's wardrobe.", "price": 349.00, "category": "shoes", "subcategory": "formal", "image_url": "https://images.pexels.com/photos/175689/pexels-photo-175689.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop", "sizes": ["40","41","42","43","44"], "colors": ["Brown"], "in_stock": True, "featured": True},
        {"product_id": "prod_shoes_002", "name": "Suede Chelsea Boots", "description": "Buttery suede Chelsea boots with elastic side panels. Effortless sophistication.", "price": 289.00, "category": "shoes", "subcategory": "boots", "image_url": "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=600&h=800&fit=crop", "sizes": ["40","41","42","43","44"], "colors": ["Tan"], "in_stock": True, "featured": False},
        {"product_id": "prod_shoes_003", "name": "Classic Stiletto Pumps", "description": "Timeless pointed-toe stilettos in patent leather. Elevate every ensemble.", "price": 319.00, "category": "shoes", "subcategory": "heels", "image_url": "https://images.pexels.com/photos/2965276/pexels-photo-2965276.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop", "sizes": ["36","37","38","39","40"], "colors": ["Black"], "in_stock": True, "featured": True},
        {"product_id": "prod_shoes_004", "name": "Woven Leather Loafers", "description": "Artisan-woven leather loafers. Italian craftsmanship meets modern ease.", "price": 259.00, "category": "shoes", "subcategory": "casual", "image_url": "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600&h=800&fit=crop", "sizes": ["40","41","42","43","44"], "colors": ["Brown"], "in_stock": True, "featured": False},
    ]

    now = datetime.now(timezone.utc).isoformat()
    for p in products:
        p["images"] = p.get("images", [])
        p["created_at"] = p.get("created_at", now)
        await db.products.update_one(
            {"product_id": p["product_id"]},
            {"$setOnInsert": p},
            upsert=True,
        )

    outfits = [
        {
            "outfit_id": "outfit_001",
            "name": "Evening Sophistication",
            "description": "A complete look for formal evenings. Anchored by the Gold Thread Evening Dress, complemented with gold accessories.",
            "base_items": ["prod_women_002", "prod_shoes_003"],
            "accessory_options": ["prod_acc_001", "prod_acc_003", "prod_acc_004"],
            "image_url": "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&h=1000&fit=crop",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "outfit_id": "outfit_002",
            "name": "Modern Gentleman",
            "description": "Sharp and contemporary. The Classic Black Blazer paired with Tailored Trousers and leather accessories.",
            "base_items": ["prod_men_001", "prod_men_002", "prod_men_003"],
            "accessory_options": ["prod_acc_002", "prod_acc_004", "prod_shoes_001"],
            "image_url": "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=800&h=1000&fit=crop",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
    ]
    for o in outfits:
        o["created_at"] = o.get("created_at", now)
        await db.outfits.update_one(
            {"outfit_id": o["outfit_id"]},
            {"$setOnInsert": o},
            upsert=True,
        )

    seeded_product_count = await db.products.count_documents({})
    seeded_outfit_count = await db.outfits.count_documents({})
    return {
        "message": "Seeded successfully",
        "product_count": seeded_product_count,
        "outfit_count": seeded_outfit_count,
    }

# ── App Setup ──

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db_checks():
    await _prepare_db_constraints()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
