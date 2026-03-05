import { useEffect, useState } from "react";
import { getTenantProfile, updateTenantSubscription } from "../services/tenant.service";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function AdminSubscriptionPage() {
  const [tenant, setTenant] = useState(null);
  const [form, setForm] = useState({
    subscriptionPlan: "free",
    subscriptionStatus: "active",
    planExpiry: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const profile = await getTenantProfile();
        setTenant(profile);
        setForm({
          subscriptionPlan: profile.subscriptionPlan || "free",
          subscriptionStatus: profile.subscriptionStatus || "active",
          planExpiry: toDateInputValue(profile.planExpiry),
        });
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load subscription settings"));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        subscriptionPlan: form.subscriptionPlan,
        subscriptionStatus: form.subscriptionStatus,
        planExpiry: form.planExpiry ? new Date(`${form.planExpiry}T00:00:00.000Z`).toISOString() : null,
      };

      const updated = await updateTenantSubscription(payload);
      setTenant(updated);
      setSuccess("Subscription updated successfully");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update subscription"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading subscription settings...</p>;
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Subscription Management</h1>

      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-500">Business</p>
        <p className="text-lg font-medium">{tenant?.businessName}</p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-600">Plan</span>
          <select
            name="subscriptionPlan"
            value={form.subscriptionPlan}
            onChange={onChange}
            className="rounded border border-slate-300 px-3 py-2"
          >
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-600">Status</span>
          <select
            name="subscriptionStatus"
            value={form.subscriptionStatus}
            onChange={onChange}
            className="rounded border border-slate-300 px-3 py-2"
          >
            <option value="active">Active</option>
            <option value="grace">Grace</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm md:col-span-2">
          <span className="text-slate-600">Plan Expiry</span>
          <input
            type="date"
            name="planExpiry"
            value={form.planExpiry}
            onChange={onChange}
            className="rounded border border-slate-300 px-3 py-2"
          />
        </label>

        {error ? <p className="text-sm text-red-600 md:col-span-2">{error}</p> : null}
        {success ? <p className="text-sm text-emerald-600 md:col-span-2">{success}</p> : null}

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-brand-600 px-3 py-2 font-medium text-white disabled:opacity-60 md:col-span-2"
        >
          {saving ? "Saving..." : "Save Subscription"}
        </button>
      </form>
    </section>
  );
}

export default AdminSubscriptionPage;

