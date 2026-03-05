import { useEffect, useMemo, useState } from "react";
import { getCustomers } from "../services/customer.service";

const toMoney = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        setCustomers(await getCustomers());
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load customers"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const query = String(search || "").trim().toLowerCase();
    if (!query) return customers;

    return customers.filter((customer) => {
      const name = String(customer.customerName || "").toLowerCase();
      const email = String(customer.customerEmail || "").toLowerCase();
      return name.includes(query) || email.includes(query);
    });
  }, [customers, search]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Customers</h1>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by customer name or email"
          className="app-input w-full md:w-80"
        />
      </div>

      {loading ? <p>Loading customers...</p> : null}
      {error ? <p className="text-red-600">{error}</p> : null}

      <div className="table-shell">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Orders</th>
              <th className="px-3 py-2">Total Spent</th>
              <th className="px-3 py-2">Last Purchase</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((customer) => (
              <tr key={customer._id} className="border-t border-slate-100">
                <td className="px-3 py-2">{customer.customerName || "N/A"}</td>
                <td className="px-3 py-2">{customer.customerEmail}</td>
                <td className="px-3 py-2">{customer.ordersCount}</td>
                <td className="px-3 py-2">{toMoney(customer.totalSpentCents)}</td>
                <td className="px-3 py-2">{new Date(customer.lastOrderDate).toLocaleString()}</td>
              </tr>
            ))}
            {!loading && filtered.length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="5">
                  No customers found. Customers appear after invoice emails include customer email.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default CustomersPage;
