import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const getErrorMessage = (err, fallback) => {
  const base = err?.response?.data?.error?.message || err?.response?.data?.message || fallback;
  const details = err?.response?.data?.error?.details;

  if (Array.isArray(details) && details.length > 0) {
    const first = details[0];
    if (first?.path && first?.message) {
      return `${base}: ${first.path} ${first.message}`;
    }
    if (first?.message) {
      return `${base}: ${first.message}`;
    }
  }

  return base;
};

function RegisterBusinessPage() {
  const navigate = useNavigate();
  const { registerBusiness, isAuthenticated } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    businessName: "",
    category: "retail",
    subscriptionPlan: "free",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await registerBusiness(form);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto mt-10 max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Register Business</h1>
      <p className="mt-1 text-sm text-slate-600">Create tenant and admin account together.</p>

      <form onSubmit={onSubmit} className="mt-4 grid gap-3">
        <input name="name" placeholder="Admin name" value={form.name} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="email" type="email" placeholder="Admin email" value={form.email} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="password" type="password" minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />
        <input name="businessName" placeholder="Business name" value={form.businessName} onChange={onChange} className="rounded border border-slate-300 px-3 py-2" required />

        <select name="category" value={form.category} onChange={onChange} className="rounded border border-slate-300 px-3 py-2">
          <option value="retail">Retail</option>
          <option value="food">Food</option>
          <option value="tech">Tech</option>
          <option value="health">Health</option>
          <option value="education">Education</option>
          <option value="other">Other</option>
        </select>

        <select name="subscriptionPlan" value={form.subscriptionPlan} onChange={onChange} className="rounded border border-slate-300 px-3 py-2">
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </select>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button disabled={submitting} className="rounded bg-brand-600 px-3 py-2 font-medium text-white disabled:opacity-60">
          {submitting ? "Creating..." : "Create Business"}
        </button>
      </form>

      <p className="mt-4 text-sm text-slate-600">
        Already have an account? <Link to="/login" className="text-brand-700">Login</Link>
      </p>
    </section>
  );
}

export default RegisterBusinessPage;
