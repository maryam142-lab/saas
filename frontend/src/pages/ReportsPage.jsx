import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { useEffect, useMemo, useState } from "react";
import { Bar, Pie } from "react-chartjs-2";
import { getDashboardAnalytics } from "../services/dashboard.service";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function ReportsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setAnalytics(await getDashboardAnalytics());
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load reports"));
      }
    };
    load();
  }, []);

  const categoryChart = useMemo(() => {
    const labels = (analytics?.stockByCategory || []).map((x) => x._id || "Uncategorized");
    const values = (analytics?.stockByCategory || []).map((x) => x.productCount);

    return {
      labels,
      datasets: [
        {
          label: "Products by Category",
          data: values,
          backgroundColor: ["#2563eb", "#16a34a", "#ea580c", "#7c3aed", "#0891b2", "#dc2626"],
        },
      ],
    };
  }, [analytics]);

  const stockChart = useMemo(() => {
    const labels = (analytics?.stockLevels || []).map((x) => x.sku);
    const values = (analytics?.stockLevels || []).map((x) => x.quantity);

    return {
      labels,
      datasets: [
        {
          label: "Stock Level by SKU",
          data: values,
          backgroundColor: "#0f766e",
        },
      ],
    };
  }, [analytics]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!analytics) return <p>Loading reports...</p>;

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Reports</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel-card">
          <h2 className="mb-3 text-lg font-semibold">Pie: Products by Category</h2>
          <Pie data={categoryChart} />
        </div>

        <div className="panel-card">
          <h2 className="mb-3 text-lg font-semibold">Bar: Stock Level by SKU</h2>
          <Bar data={stockChart} />
        </div>
      </div>
    </section>
  );
}

export default ReportsPage;
