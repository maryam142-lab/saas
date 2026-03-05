import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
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
      await login(form);
      const redirect = location.state?.from?.pathname || "/dashboard";
      navigate(redirect, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Login failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 px-4 py-10">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-slate-900 p-8 text-white shadow-xl">
          <p className="inline-flex rounded-full bg-slate-700 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
            Stock SaaS
          </p>
          <h1 className="mt-6 text-4xl font-bold">Welcome Back</h1>
          <p className="mt-3 max-w-sm text-sm text-slate-200">
            Monitor products, close sales faster, and send invoices by email from one dashboard.
          </p>
        </div>

        <div className="panel-card rounded-2xl p-8">
          <h2 className="text-2xl font-semibold">Sign In</h2>
          <p className="mt-1 text-sm text-slate-600">Use your business account credentials.</p>

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
              <input
                name="email"
                type="email"
                placeholder="you@business.com"
                value={form.email}
                onChange={onChange}
                className="app-input w-full"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
              <input
                name="password"
                type="password"
                placeholder="Enter password"
                value={form.password}
                onChange={onChange}
                className="app-input w-full"
                required
              />
            </label>

            <div className="flex items-center justify-between text-sm">
              <button type="button" className="text-slate-500 hover:text-slate-700">
                Forgot password?
              </button>
              <Link to="/register-business" className="font-semibold text-blue-700 hover:text-blue-800">
                Create business
              </Link>
            </div>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 disabled:opacity-60">
              {submitting ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
