import React, { useEffect, useState } from "react";
import api from "../api";

const emptyProduct = { name: "", price: "", category_id: "" };

function Menu() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [categoryName, setCategoryName] = useState("");
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [showInactive, setShowInactive] = useState(false);

  const load = async () => {
    const [categoryRes, productRes] = await Promise.all([
      api.get("/categories"),
      api.get("/products?include_inactive=true"),
    ]);
    setCategories(categoryRes.data);
    setProducts(productRes.data);
    setForm((prev) => ({ ...prev, category_id: prev.category_id || String(categoryRes.data[0]?.id || "") }));
  };

  useEffect(() => { load().catch(() => setMessage("Could not load menu data.")); }, []);

  const submitProduct = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      if (editing) await api.patch(`/products/${editing}`, form);
      else await api.post("/products", form);
      setForm({ ...emptyProduct, category_id: String(categories[0]?.id || "") });
      setEditing(null);
      await load();
      setMessage("Menu item saved.");
    } catch (err) {
      setMessage(err.response?.data?.error || "Could not save menu item.");
    }
  };

  const editProduct = (product) => {
    setEditing(product.id);
    setForm({ name: product.name, price: String(product.price), category_id: String(product.category_id) });
  };

  const toggleActive = async (product) => {
    try {
      await api.patch(`/products/${product.id}`, { is_active: !product.is_active });
      await load();
      setMessage(product.is_active ? "Menu item hidden from the POS." : "Menu item is active on the POS.");
    } catch (err) {
      setMessage(err.response?.data?.error || "Could not update menu item.");
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post("/categories", { name: categoryName });
      setCategoryName("");
      await load();
      setMessage("Category added.");
    } catch (err) {
      setMessage(err.response?.data?.error || "Could not add category.");
    }
  };

  return (
    <div className="inventory-page">
      <h1>Menu Management</h1>
      <p>Add, update, and temporarily hide products shown on the POS.</p>
      {message && <p role="status">{message}</p>}
      <form className="new-ingredient-form" onSubmit={submitProduct}>
        <h3>{editing ? "Edit Menu Item" : "Add Menu Item"}</h3>
        <div className="form-row">
          <input required maxLength="100" placeholder="Product name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required type="number" min="0.01" step="0.01" placeholder="Price (₱)" value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
            <option value="">Choose category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="complete-btn" type="submit">{editing ? "Save Changes" : "Add Product"}</button>
          {editing && <button className="menu-btn menu-btn-secondary" type="button" onClick={() => { setEditing(null); setForm(emptyProduct); }}>Cancel</button>}
        </div>
      </form>
      <form className="new-ingredient-form" onSubmit={addCategory}>
        <h3>Add Category</h3>
        <div className="form-row">
          <input required maxLength="50" placeholder="Category name" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} />
          <button className="menu-btn menu-btn-primary" type="submit">Add Category</button>
        </div>
      </form>
      <label style={{ display: "inline-flex", gap: 8, margin: "18px 0" }}>
        <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
        Show inactive items
      </label>
      <table className="reports-table">
        <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {products.filter((p) => showInactive || p.is_active).map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td><td>{categories.find((c) => c.id === p.category_id)?.name || "—"}</td>
              <td>₱{Number(p.price).toFixed(2)}</td><td>{p.is_active ? "Active" : "Inactive"}</td>
              <td className="menu-actions"><button className="menu-btn menu-btn-secondary" type="button" onClick={() => editProduct(p)}>Edit</button>{" "}
                <button className={`menu-btn ${p.is_active ? "menu-btn-danger" : "menu-btn-success"}`} type="button" onClick={() => toggleActive(p)}>{p.is_active ? "Deactivate" : "Activate"}</button></td>
            </tr>
          ))}
          {!products.length && <tr><td colSpan="5" className="empty-state">No menu items found.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export default Menu;
