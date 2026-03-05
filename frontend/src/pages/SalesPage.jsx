import { useEffect, useMemo, useState } from "react";
import { createSale, downloadSaleInvoice, emailSaleInvoice, exportSalesCsv, getSales } from "../services/sale.service";
import { getProducts } from "../services/product.service";
import { useAuth } from "../context/AuthContext.jsx";

const SALES_PAGE_SIZE = 10;
const PRODUCT_PICKER_LIMIT = 50;

const toMoney = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function SalesPage() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [salesMeta, setSalesMeta] = useState({ page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState("");
  const [emailingInvoiceId, setEmailingInvoiceId] = useState("");
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [exportFilename, setExportFilename] = useState("sales");

  const canExportSales = user?.role === "admin" || user?.role === "manager";
  const canEmailInvoice = user?.role === "admin" || user?.role === "manager";

  const loadSales = async (page = 1) => {
    const response = await getSales({ page, limit: SALES_PAGE_SIZE });
    setSales(response.data || []);
    setSalesMeta(response.meta || { page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
  };

  const loadProducts = async () => {
    setLoadingProducts(true);
    try {
      const response = await getProducts({ page: 1, limit: PRODUCT_PICKER_LIMIT });
      const productData = response.data || [];
      setProducts(productData);

      if (productData.length === 0) {
        setSelectedProduct("");
      } else if (!selectedProduct || !productData.some((p) => p._id === selectedProduct)) {
        setSelectedProduct(productData[0]._id);
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadData = async (page = 1) => {
    setError("");
    setSuccess("");

    const [salesResult, productsResult] = await Promise.allSettled([
      loadSales(page),
      loadProducts(),
    ]);

    if (salesResult.status === "rejected") {
      setError(getErrorMessage(salesResult.reason, "Failed to load sales"));
      setSales([]);
      setSalesMeta({ page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
    }

    if (productsResult.status === "rejected") {
      const message = getErrorMessage(productsResult.reason, "Failed to load products");
      setError((prev) => (prev ? `${prev} | ${message}` : message));
      setProducts([]);
      setSelectedProduct("");
    }
  };

  useEffect(() => {
    loadData(1);
  }, []);

  const productOptions = useMemo(
    () => products.map((p) => ({ id: p._id, label: `${p.name} (${p.sku})` })),
    [products]
  );

  const onCreateSale = async (e) => {
    e.preventDefault();

    if (!selectedProduct) {
      setError("Please select a product before creating a sale");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await createSale({
        products: [{ product: selectedProduct, quantity: Number(quantity) }],
        customerName: customerName || undefined,
        customerEmail: customerEmail || undefined,
      });
      setQuantity(1);
      setCustomerName("");
      setCustomerEmail("");
      await loadData(salesMeta.page || 1);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create sale"));
    } finally {
      setSubmitting(false);
    }
  };

  const onExportCsv = async () => {
    if (!canExportSales) return;
    try {
      setExporting(true);
      setSuccess("");
      const blob = await exportSalesCsv({
        from: exportFrom || undefined,
        to: exportTo || undefined,
        filename: exportFilename || undefined,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${exportFilename || "sales"}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to export sales"));
    } finally {
      setExporting(false);
    }
  };

  const onDownloadInvoice = async (saleId) => {
    try {
      setDownloadingInvoiceId(saleId);
      setSuccess("");
      const blob = await downloadSaleInvoice(saleId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `invoice-${saleId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to download invoice"));
    } finally {
      setDownloadingInvoiceId("");
    }
  };

  const onEmailInvoice = async (saleId) => {
    if (!canEmailInvoice) return;
    const emailInput = window.prompt("Recipient email (leave blank to use your account email):", "");
    const email = typeof emailInput === "string" ? emailInput.trim() : "";
    if (!email && !user?.email) {
      setError("No account email found. Please enter a recipient email.");
      return;
    }
    try {
      setEmailingInvoiceId(saleId);
      const payload = email ? { customerEmail: email } : {};
      const result = await emailSaleInvoice(saleId, payload);
      setSuccess(`Invoice emailed to ${result?.recipient || "recipient"}`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to email invoice"));
    } finally {
      setEmailingInvoiceId("");
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Sales</h1>
        {canExportSales ? (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={exportFrom}
              onChange={(event) => setExportFrom(event.target.value)}
              className="app-input"
              title="From date"
            />
            <input
              type="date"
              value={exportTo}
              onChange={(event) => setExportTo(event.target.value)}
              className="app-input"
              title="To date"
            />
            <input
              value={exportFilename}
              onChange={(event) => setExportFilename(event.target.value)}
              className="app-input w-32"
              placeholder="filename"
            />
            <button
              onClick={onExportCsv}
              disabled={exporting}
              className="btn-muted disabled:opacity-60"
            >
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          </div>
        ) : null}
      </div>

      <form onSubmit={onCreateSale} className="panel-card grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <input
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="app-input"
          placeholder="Customer name (optional)"
        />
        <input
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          className="app-input"
          placeholder="Customer email (optional)"
          type="email"
        />
        <select
          value={selectedProduct}
          onChange={(e) => setSelectedProduct(e.target.value)}
          className="app-input"
          required
          disabled={loadingProducts || productOptions.length === 0}
        >
          {loadingProducts ? <option value="">Loading products...</option> : null}
          {!loadingProducts && productOptions.length === 0 ? <option value="">No products available</option> : null}
          {!loadingProducts
            ? productOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))
            : null}
        </select>

        <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="app-input" required />

        <button disabled={submitting || loadingProducts || productOptions.length === 0} className="btn-primary disabled:opacity-60">
          {submitting ? "Creating..." : "Create Sale"}
        </button>
      </form>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {success ? <p className="text-sm text-emerald-600">{success}</p> : null}

      <div className="table-shell">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Items</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Invoice</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => (
              <tr key={sale._id} className="border-t border-slate-100">
                <td className="px-3 py-2">{new Date(sale.date).toLocaleString()}</td>
                <td className="px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-800">{sale.customerName || "Walk-in Customer"}</p>
                    <p className="text-xs text-slate-500">{sale.customerEmail || "-"}</p>
                  </div>
                </td>
                <td className="px-3 py-2">{sale.products.length}</td>
                <td className="px-3 py-2">{toMoney(sale.totalAmountCents)}</td>
                <td className="px-3 py-2 font-mono text-xs text-slate-500">{String(sale._id).slice(-8)}</td>
                <td className="px-3 py-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => onDownloadInvoice(sale._id)}
                      disabled={downloadingInvoiceId === sale._id}
                      className="btn-muted px-2 py-1 text-xs disabled:opacity-60"
                    >
                      {downloadingInvoiceId === sale._id ? "Downloading..." : "Download PDF"}
                    </button>
                    {canEmailInvoice ? (
                      <button
                        onClick={() => onEmailInvoice(sale._id)}
                        disabled={emailingInvoiceId === sale._id}
                        className="btn-muted px-2 py-1 text-xs disabled:opacity-60"
                      >
                        {emailingInvoiceId === sale._id ? "Sending..." : "Send Email"}
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {sales.length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="6">No sales found.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="panel-card flex items-center justify-between px-4 py-3 text-sm">
        <p>
          Page {salesMeta.page || 1} of {salesMeta.pages || 1} ({salesMeta.total || 0} items)
        </p>
        <div className="flex gap-2">
          <button
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50"
            onClick={() => loadData((salesMeta.page || 1) - 1)}
            disabled={!salesMeta.hasPrevPage || submitting}
          >
            Previous
          </button>
          <button
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50"
            onClick={() => loadData((salesMeta.page || 1) + 1)}
            disabled={!salesMeta.hasNextPage || submitting}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

export default SalesPage;
