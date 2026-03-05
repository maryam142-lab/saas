import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteProduct, exportProductsCsv, getProducts } from "../services/product.service";

const PAGE_SIZE = 10;

const toMoney = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [exportFilename, setExportFilename] = useState("products");

  const loadProducts = async (page = 1) => {
    try {
      setLoading(true);
      setError("");
      const response = await getProducts({ page, limit: PAGE_SIZE });
      setProducts(response.data || []);
      setMeta(response.meta || { page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load products"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts(1);
  }, []);

  const onDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;

    try {
      await deleteProduct(id);
      await loadProducts(meta.page || 1);
    } catch (err) {
      alert(getErrorMessage(err, "Delete failed"));
    }
  };

  const onExportCsv = async () => {
    try {
      setExporting(true);
      const blob = await exportProductsCsv({
        from: exportFrom || undefined,
        to: exportTo || undefined,
        filename: exportFilename || undefined,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${exportFilename || "products"}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(getErrorMessage(err, "Export failed"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Products</h1>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={exportFrom}
            onChange={(event) => setExportFrom(event.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-2 text-sm"
            title="From date"
          />
          <input
            type="date"
            value={exportTo}
            onChange={(event) => setExportTo(event.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-2 text-sm"
            title="To date"
          />
          <input
            value={exportFilename}
            onChange={(event) => setExportFilename(event.target.value)}
            className="w-36 rounded border border-slate-300 bg-white px-2 py-2 text-sm"
            placeholder="filename"
          />
          <button
            onClick={onExportCsv}
            disabled={exporting}
            className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-medium disabled:opacity-60"
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
          <Link to="/products/new" className="btn-primary">
            Add Product
          </Link>
        </div>
      </div>

      <div className="panel-card grid gap-3 md:grid-cols-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by product name or SKU"
          className="app-input"
        />
        <select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)} className="app-input">
          <option value="all">All stock status</option>
          <option value="in-stock">In Stock</option>
          <option value="low-stock">Low Stock</option>
          <option value="out-of-stock">Out of Stock</option>
        </select>
        <div className="text-sm text-slate-600 md:text-right md:pt-2">
          Showing {products.filter((product) => matchesProductFilter(product, search, stockFilter)).length} of {products.length} products
        </div>
      </div>

      {loading ? <p>Loading products...</p> : null}
      {error ? <p className="text-red-600">{error}</p> : null}

      <div className="table-shell">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">Image</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">SKU</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Price</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.filter((product) => matchesProductFilter(product, search, stockFilter)).map((product) => (
              <tr key={product._id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                    {String(product.name || "?").slice(0, 1).toUpperCase()}
                  </span>
                </td>
                <td className="px-3 py-2">{product.name}</td>
                <td className="px-3 py-2">{product.sku}</td>
                <td className="px-3 py-2">{product.category}</td>
                <td className="px-3 py-2">{toMoney(product.priceCents)}</td>
                <td className="px-3 py-2">{product.quantity}</td>
                <td className="px-3 py-2">
                  <StockStatus product={product} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex gap-2">
                    <Link to={`/products/${product._id}/edit`} className="rounded bg-blue-600 px-2 py-1 text-white">
                      Edit
                    </Link>
                    <button onClick={() => onDelete(product._id)} className="rounded bg-red-600 px-2 py-1 text-white">
                      Delete
                    </button>
                    <button className="rounded bg-slate-500 px-2 py-1 text-white">View</button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && products.filter((product) => matchesProductFilter(product, search, stockFilter)).length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="8">
                  No products found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="panel-card flex items-center justify-between px-4 py-3 text-sm">
        <p>
          Page {meta.page || 1} of {meta.pages || 1} ({meta.total || 0} items)
        </p>
        <div className="flex gap-2">
          <button
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50"
            onClick={() => loadProducts((meta.page || 1) - 1)}
            disabled={!meta.hasPrevPage || loading}
          >
            Previous
          </button>
          <button
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50"
            onClick={() => loadProducts((meta.page || 1) + 1)}
            disabled={!meta.hasNextPage || loading}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

const matchesProductFilter = (product, search, stockFilter) => {
  const query = String(search || "").trim().toLowerCase();
  const name = String(product?.name || "").toLowerCase();
  const sku = String(product?.sku || "").toLowerCase();

  const stockState = getStockState(product);
  const stockMatches =
    stockFilter === "all" ||
    (stockFilter === "in-stock" && stockState === "in-stock") ||
    (stockFilter === "low-stock" && stockState === "low-stock") ||
    (stockFilter === "out-of-stock" && stockState === "out-of-stock");

  if (!query) return stockMatches;
  return stockMatches && (name.includes(query) || sku.includes(query));
};

const getStockState = (product) => {
  if (Number(product?.quantity || 0) <= 0) return "out-of-stock";
  if (product?.isLowStock) return "low-stock";
  return "in-stock";
};

function StockStatus({ product }) {
  const state = getStockState(product);
  if (state === "out-of-stock") {
    return <span className="status-chip bg-red-100 text-red-700">Out of Stock</span>;
  }
  if (state === "low-stock") {
    return <span className="status-chip bg-amber-100 text-amber-700">Low Stock</span>;
  }
  return <span className="status-chip bg-emerald-100 text-emerald-700">In Stock</span>;
}

export default ProductsPage;
