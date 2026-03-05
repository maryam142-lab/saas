import { useEffect, useState } from "react";
import { getActivityLogs } from "../services/activity.service";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = async (page = 1) => {
    try {
      setLoading(true);
      setError("");
      const result = await getActivityLogs({ page, limit: 20 });
      setLogs(result.data || []);
      setMeta(result.meta || { page: 1, pages: 1, total: 0, hasNextPage: false, hasPrevPage: false });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load activity logs"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(1);
  }, []);

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Activity Logs</h1>

      {loading ? <p>Loading activity logs...</p> : null}
      {error ? <p className="text-red-600">{error}</p> : null}

      <div className="table-shell">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">IP Address</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log._id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-800">{log.userId?.name || "System"}</p>
                    <p className="text-xs text-slate-500">{log.userId?.email || "-"}</p>
                  </div>
                </td>
                <td className="px-3 py-2">{String(log.action || "").replaceAll("_", " ")}</td>
                <td className="px-3 py-2">{new Date(log.date).toLocaleString()}</td>
                <td className="px-3 py-2">{log.ip || "-"}</td>
              </tr>
            ))}
            {!loading && logs.length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="4">
                  No activity logs found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="panel-card flex items-center justify-between px-4 py-3 text-sm">
        <p>
          Page {meta.page || 1} of {meta.pages || 1} ({meta.total || 0} records)
        </p>
        <div className="flex gap-2">
          <button
            className="btn-muted disabled:opacity-50"
            onClick={() => loadLogs((meta.page || 1) - 1)}
            disabled={!meta.hasPrevPage || loading}
          >
            Previous
          </button>
          <button
            className="btn-muted disabled:opacity-50"
            onClick={() => loadLogs((meta.page || 1) + 1)}
            disabled={!meta.hasNextPage || loading}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

export default ActivityLogsPage;
