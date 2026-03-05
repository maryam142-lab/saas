import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  ArcElement,
} from "chart.js";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { getDashboardAnalytics } from "../services/dashboard.service";
import { useAuth } from "../context/AuthContext.jsx";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend
);

const toMoney = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === "staff") {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const response = await getDashboardAnalytics();
        setData(response);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load dashboard"));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const monthlySalesChart = useMemo(() => {
    const labels = (data?.monthlySales || []).map((item) => `${item._id.month}/${item._id.year}`);
    const totals = (data?.monthlySales || []).map((item) => Number(item.totalAmountCents || 0) / 100);

    return {
      labels,
      datasets: [
        {
          label: "Monthly Sales",
          data: totals,
          borderColor: "#2563eb",
          backgroundColor: "rgba(37,99,235,0.2)",
        },
      ],
    };
  }, [data]);

  const categoryPie = useMemo(() => {
    const labels = (data?.stockByCategory || []).map((item) => item._id || "Uncategorized");
    const values = (data?.stockByCategory || []).map((item) => item.totalStock);

    return {
      labels,
      datasets: [
        {
          label: "Stock by Category",
          data: values,
          backgroundColor: ["#2563eb", "#16a34a", "#ea580c", "#7c3aed", "#0891b2", "#dc2626"],
        },
      ],
    };
  }, [data]);

  const stockBar = useMemo(() => {
    const labels = (data?.stockLevels || []).map((item) => item.name);
    const values = (data?.stockLevels || []).map((item) => item.quantity);

    return {
      labels,
      datasets: [
        {
          label: "Stock Levels",
          data: values,
          backgroundColor: "#1d4ed8",
        },
      ],
    };
  }, [data]);

  if (user?.role === "staff") {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="panel-card">
          <p className="text-slate-700">Your account can create sales and download invoices.</p>
          <Link to="/sales" className="btn-primary mt-3 inline-block">
            Go To Sales
          </Link>
        </div>
      </section>
    );
  }

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Products" value={data?.totals?.totalProducts || 0} accent="bg-blue-600" />
        <StatCard label="Low Stock Items" value={data?.totals?.lowStockCount || 0} accent="bg-amber-500" />
        <StatCard label="Total Revenue" value={toMoney(data?.totals?.totalSalesAmountCents || 0)} accent="bg-emerald-500" />
        <StatCard label="Total Sales" value={data?.totals?.salesCount || 0} accent="bg-slate-800" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Monthly Sales Trends">
          <Line data={monthlySalesChart} />
        </Card>
        <Card title="Stock Distribution by Category">
          <Doughnut data={categoryPie} />
        </Card>
      </div>

      <Card title="Bar Chart: Stock Levels">
        <Bar data={stockBar} />
      </Card>
    </section>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="metric-card">
      <div className="flex items-start justify-between">
        <p className="text-sm font-semibold text-slate-500">{label}</p>
        <span className={`h-2.5 w-2.5 rounded-full ${accent}`} />
      </div>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="panel-card">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}

export default DashboardPage;
