import requests
import sys
import json
from datetime import datetime

class ThreadbareTheoryAPITester:
    def __init__(self, base_url="https://wardrobe-builder-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True, details)
                    return True, response_data
                except:
                    self.log_test(name, True, f"{details} (No JSON response)")
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    error_msg = error_data.get('detail', 'Unknown error')
                    self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}: {error_msg}")
                except:
                    self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}")
                return False, {}

        except requests.exceptions.Timeout:
            self.log_test(name, False, "Request timeout")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_seed_data(self):
        """Test seeding initial data"""
        success, response = self.run_test(
            "Seed Data",
            "POST",
            "seed",
            200
        )
        return success

    def test_get_products(self):
        """Test getting all products"""
        success, response = self.run_test(
            "Get All Products",
            "GET",
            "products",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Found {len(response)} products")
            return True
        elif success:
            self.log_test("Get All Products - Data Check", False, "No products returned")
            return False
        return success

    def test_get_products_by_category(self):
        """Test filtering products by category"""
        success, response = self.run_test(
            "Get Men's Products",
            "GET",
            "products?category=men",
            200
        )
        if success and isinstance(response, list):
            men_products = [p for p in response if p.get('category') == 'men']
            if len(men_products) > 0:
                print(f"   Found {len(men_products)} men's products")
                return True
            else:
                self.log_test("Get Men's Products - Filter Check", False, "No men's products found")
                return False
        return success

    def test_get_featured_products(self):
        """Test getting featured products"""
        success, response = self.run_test(
            "Get Featured Products",
            "GET",
            "products?featured=true",
            200
        )
        if success and isinstance(response, list):
            featured_count = len([p for p in response if p.get('featured')])
            print(f"   Found {featured_count} featured products")
            return True
        return success

    def test_get_outfits(self):
        """Test getting outfits"""
        success, response = self.run_test(
            "Get Outfits",
            "GET",
            "outfits",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Found {len(response)} outfits")
            return True
        elif success:
            self.log_test("Get Outfits - Data Check", False, "No outfits returned")
            return False
        return success

    def test_register_user(self):
        """Test user registration"""
        timestamp = int(datetime.now().timestamp())
        test_user = {
            "name": f"Test User {timestamp}",
            "email": f"test.user.{timestamp}@threadbare.test",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and response.get('token') and response.get('user'):
            self.token = response['token']
            self.user_id = response['user']['user_id']
            print(f"   Registered user: {response['user']['email']}")
            return True
        elif success:
            self.log_test("User Registration - Token Check", False, "No token in response")
            return False
        return success

    def test_login_user(self):
        """Test user login with existing credentials"""
        # Create a new user first
        timestamp = int(datetime.now().timestamp())
        register_data = {
            "name": f"Login Test User {timestamp}",
            "email": f"login.test.{timestamp}@threadbare.test",
            "password": "LoginTest123!"
        }
        
        # Register first
        reg_success, reg_response = self.run_test(
            "Pre-Login Registration",
            "POST",
            "auth/register",
            200,
            data=register_data
        )
        
        if not reg_success:
            return False
            
        # Now test login
        login_data = {
            "email": register_data["email"],
            "password": register_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and response.get('token') and response.get('user'):
            print(f"   Logged in user: {response['user']['email']}")
            return True
        elif success:
            self.log_test("User Login - Token Check", False, "No token in response")
            return False
        return success

    def test_get_user_profile(self):
        """Test getting current user profile"""
        if not self.token:
            self.log_test("Get User Profile", False, "No auth token available")
            return False
            
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200
        )
        
        if success and response.get('user_id'):
            print(f"   Profile for user: {response.get('email')}")
            return True
        return success

    def test_add_to_cart(self):
        """Test adding item to cart"""
        if not self.token:
            self.log_test("Add to Cart", False, "No auth token available")
            return False
            
        cart_item = {
            "product_id": "prod_men_001",
            "quantity": 1,
            "size": "M",
            "color": "Black"
        }
        
        success, response = self.run_test(
            "Add to Cart",
            "POST",
            "cart/add",
            200,
            data=cart_item
        )
        return success

    def test_get_cart(self):
        """Test getting cart contents"""
        if not self.token:
            self.log_test("Get Cart", False, "No auth token available")
            return False
            
        success, response = self.run_test(
            "Get Cart",
            "GET",
            "cart",
            200
        )
        
        if success and 'items' in response and 'total' in response:
            print(f"   Cart has {len(response['items'])} items, total: ${response['total']}")
            return True
        return success

    def test_chat_message(self):
        """Test AI chat functionality"""
        chat_data = {
            "message": "What's your best men's blazer?",
            "session_id": f"test_session_{int(datetime.now().timestamp())}"
        }
        
        success, response = self.run_test(
            "AI Chat Message",
            "POST",
            "chat/message",
            200,
            data=chat_data
        )
        
        if success and response.get('response'):
            print(f"   AI Response: {response['response'][:100]}...")
            return True
        elif success:
            self.log_test("AI Chat Message - Response Check", False, "No response in chat reply")
            return False
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Threadbare Theory API Tests")
        print(f"   Base URL: {self.base_url}")
        print("=" * 60)

        # Test sequence
        tests = [
            ("Seed Data", self.test_seed_data),
            ("Products API", self.test_get_products),
            ("Category Filtering", self.test_get_products_by_category),
            ("Featured Products", self.test_get_featured_products),
            ("Outfits API", self.test_get_outfits),
            ("User Registration", self.test_register_user),
            ("User Login", self.test_login_user),
            ("User Profile", self.test_get_user_profile),
            ("Add to Cart", self.test_add_to_cart),
            ("Get Cart", self.test_get_cart),
            ("AI Chat", self.test_chat_message),
        ]

        for test_name, test_func in tests:
            try:
                test_func()
            except Exception as e:
                self.log_test(test_name, False, f"Exception: {str(e)}")

        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed. Check details above.")
            return 1

def main():
    tester = ThreadbareTheoryAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())