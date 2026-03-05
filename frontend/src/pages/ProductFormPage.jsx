import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createProduct, getProductById, updateProduct } from "../services/product.service";

const centsToDecimalString = (cents) => (Number(cents || 0) / 100).toFixed(2);
const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function ProductFormPage({ mode }) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    price: "",
    quantity: "",
    lowStockThreshold: "5",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isEdit = mode === "edit";

  useEffect(() => {
    const load = async () => {
      if (!isEdit || !id) return;

      try {
        const data = await getProductById(id);
        setForm({
          name: data.name || "",
          sku: data.sku || "",
          category: data.category || "",
          price: centsToDecimalString(data.priceCents),
          quantity: String(data.quantity ?? ""),
          lowStockThreshold: String(data.lowStockThreshold ?? "5"),
        });
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load product"));
      }
    };

    load();
  }, [id, isEdit]);

  const onChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const priceNumeric = Number(form.price);
    if (!Number.isFinite(priceNumeric) || priceNumeric < 0) {
      setError("Price must be a valid non-negative number");
      setSubmitting(false);
      return;
    }

    const payload = {
      ...form,
      priceCents: Math.round(priceNumeric * 100),
      quantity: Number(form.quantity),
      lowStockThreshold: Number(form.lowStockThreshold),
    };

    try {
      if (isEdit) {
        await updateProduct(id, payload);
      } else {
        await createProduct(payload);
      }

      navigate("/products");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save product"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">{isEdit ? "Edit Product" : "Add Product"}</h1>

      <form onSubmit={onSubmit} className="mt-4 grid gap-3">
        <input name="name" placeholder="Name" value={form.name} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="sku" placeholder="SKU" value={form.sku} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="category" placeholder="Category" value={form.category} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="price" type="number" min="0" step="0.01" placeholder="Price" value={form.price} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="quantity" type="number" min="0" placeholder="Quantity" value={form.quantity} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="lowStockThreshold" type="number" min="0" placeholder="Low stock threshold" value={form.lowStockThreshold} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button disabled={submitting} className="rounded bg-brand-600 px-3 py-2 font-medium text-white disabled:opacity-60">
          {submitting ? "Saving..." : "Save Product"}
        </button>
      </form>
    </section>
  );
}

export default ProductFormPage;
