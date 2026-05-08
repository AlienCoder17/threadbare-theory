import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "men",
  subcategory: "",
  image_url: "",
  sizes: "",
  colors: "",
  in_stock: true,
  featured: false,
};

function toPayload(form) {
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    price: Number(form.price),
    category: form.category,
    subcategory: form.subcategory.trim() || null,
    image_url: form.image_url.trim(),
    sizes: form.sizes.trim() ? form.sizes.split(",").map((s) => s.trim()).filter(Boolean) : [],
    colors: form.colors.trim() ? form.colors.split(",").map((c) => c.trim()).filter(Boolean) : [],
    in_stock: Boolean(form.in_stock),
    featured: Boolean(form.featured),
  };
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    const res = await fetch(`${API}/products`, { credentials: "include" });
    const data = await res.json();
    setProducts(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadProducts().catch(() => toast.error("Failed to load products"));
    }
  }, [user?.role]);

  if (!loading && (!user || user.role !== "admin")) {
    return <Navigate to="/" replace />;
  }

  const startEdit = (p) => {
    setEditingId(p.product_id);
    setForm({
      name: p.name || "",
      description: p.description || "",
      price: String(p.price ?? ""),
      category: p.category || "men",
      subcategory: p.subcategory || "",
      image_url: p.image_url || "",
      sizes: (p.sizes || []).join(", "),
      colors: (p.colors || []).join(", "),
      in_stock: !!p.in_stock,
      featured: !!p.featured,
    });
  };

  const clearForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = toPayload(form);
      const url = editingId ? `${API}/products/${editingId}` : `${API}/products`;
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(editingId ? "Update failed" : "Create failed");
      toast.success(editingId ? "Product updated" : "Product created");
      clearForm();
      await loadProducts();
    } catch (err) {
      toast.error(err.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (productId) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      const res = await fetch(`${API}/products/${productId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Product deleted");
      await loadProducts();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    }
  };

  return (
    <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 max-w-[1400px] mx-auto">
      <h1 className="text-3xl mb-8">Admin Product Management</h1>

      <form onSubmit={onSubmit} className="grid md:grid-cols-2 gap-4 mb-10">
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" className="bg-white/5 border border-white/20 p-3" required />
        <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Price" type="number" step="0.01" className="bg-white/5 border border-white/20 p-3" required />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-white/5 border border-white/20 p-3">
          <option value="men">men</option>
          <option value="women">women</option>
          <option value="accessories">accessories</option>
          <option value="shoes">shoes</option>
        </select>
        <input value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="Subcategory" className="bg-white/5 border border-white/20 p-3" />
        <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="Image URL" className="bg-white/5 border border-white/20 p-3 md:col-span-2" required />
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="bg-white/5 border border-white/20 p-3 md:col-span-2" rows={3} required />
        <input value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} placeholder="Sizes (comma separated)" className="bg-white/5 border border-white/20 p-3" />
        <input value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} placeholder="Colors (comma separated)" className="bg-white/5 border border-white/20 p-3" />
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.in_stock} onChange={(e) => setForm({ ...form, in_stock: e.target.checked })} /> In stock</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
        <div className="md:col-span-2 flex gap-3">
          <button disabled={saving} className="px-6 py-3 bg-[#D4AF37] text-black">{editingId ? "Update Product" : "Create Product"}</button>
          {editingId && <button type="button" onClick={clearForm} className="px-6 py-3 border border-white/30">Cancel Edit</button>}
        </div>
      </form>

      <div className="space-y-3">
        {products.map((p) => (
          <div key={p.product_id} className="border border-white/10 p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-white/50">{p.category}</p>
              <p className="text-lg">{p.name}</p>
              <p className="text-sm text-[#D4AF37]">${Number(p.price).toFixed(2)}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => startEdit(p)} className="px-4 py-2 border border-white/30">Edit</button>
              <button onClick={() => onDelete(p.product_id)} className="px-4 py-2 border border-red-500/60 text-red-400">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
