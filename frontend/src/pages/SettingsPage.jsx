import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { changePassword, updateMe } from "../services/auth.service";
import { sendTestEmail } from "../services/email.service";
import { getTenantProfile, updateTenantProfile } from "../services/tenant.service";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [companyForm, setCompanyForm] = useState({ businessName: "", category: "retail" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "" });
  const [testEmail, setTestEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const tenant = await getTenantProfile();
        setProfileForm({
          name: user?.name || "",
          email: user?.email || "",
        });
        setCompanyForm({
          businessName: tenant?.businessName || "",
          category: tenant?.category || "retail",
        });
        setTestEmail(user?.email || "");
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load settings"));
      }
    };
    load();
  }, [user?.email, user?.name]);

  const submitProfile = async (event) => {
    event.preventDefault();
    try {
      setError("");
      setSuccess("");
      await updateMe(profileForm);
      await refreshUser();
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update profile"));
    }
  };

  const submitCompany = async (event) => {
    event.preventDefault();
    try {
      setError("");
      setSuccess("");
      await updateTenantProfile(companyForm);
      setSuccess("Company details updated successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update company details"));
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    try {
      setError("");
      setSuccess("");
      await changePassword(passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      setSuccess("Password changed successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to change password"));
    }
  };

  const triggerTestEmail = async (event) => {
    event.preventDefault();
    try {
      setError("");
      setSuccess("");
      const result = await sendTestEmail(testEmail);
      setSuccess(result?.message || `Test email sent to ${testEmail}`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send test email"));
    }
  };

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {success ? <p className="text-sm text-emerald-600">{success}</p> : null}

      <form onSubmit={submitProfile} className="panel-card grid gap-3 md:grid-cols-2">
        <h2 className="text-lg font-semibold md:col-span-2">Update Profile</h2>
        <input
          value={profileForm.name}
          onChange={(event) => setProfileForm((prev) => ({ ...prev, name: event.target.value }))}
          className="app-input"
          placeholder="Full name"
          required
        />
        <input
          value={profileForm.email}
          onChange={(event) => setProfileForm((prev) => ({ ...prev, email: event.target.value }))}
          className="app-input"
          placeholder="Email"
          type="email"
          required
        />
        <button className="btn-primary md:col-span-2" type="submit">
          Save Profile
        </button>
      </form>

      <form onSubmit={submitCompany} className="panel-card grid gap-3 md:grid-cols-2">
        <h2 className="text-lg font-semibold md:col-span-2">Company Details</h2>
        <input
          value={companyForm.businessName}
          onChange={(event) => setCompanyForm((prev) => ({ ...prev, businessName: event.target.value }))}
          className="app-input"
          placeholder="Business name"
          required
        />
        <select
          value={companyForm.category}
          onChange={(event) => setCompanyForm((prev) => ({ ...prev, category: event.target.value }))}
          className="app-input"
        >
          <option value="retail">Retail</option>
          <option value="food">Food</option>
          <option value="tech">Tech</option>
          <option value="health">Health</option>
          <option value="education">Education</option>
          <option value="other">Other</option>
        </select>
        <button className="btn-primary md:col-span-2" type="submit">
          Save Company Details
        </button>
      </form>

      <form onSubmit={submitPassword} className="panel-card grid gap-3 md:grid-cols-2">
        <h2 className="text-lg font-semibold md:col-span-2">Change Password</h2>
        <input
          value={passwordForm.currentPassword}
          onChange={(event) => setPasswordForm((prev) => ({ ...prev, currentPassword: event.target.value }))}
          className="app-input"
          placeholder="Current password"
          type="password"
          required
        />
        <input
          value={passwordForm.newPassword}
          onChange={(event) => setPasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))}
          className="app-input"
          placeholder="New password"
          type="password"
          minLength={8}
          required
        />
        <button className="btn-primary md:col-span-2" type="submit">
          Update Password
        </button>
      </form>

      <form onSubmit={triggerTestEmail} className="panel-card grid gap-3 md:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-lg font-semibold">Email Settings</h2>
          <p className="mt-1 text-sm text-slate-600">Send a test email using backend SMTP configuration.</p>
        </div>
        <input
          value={testEmail}
          onChange={(event) => setTestEmail(event.target.value)}
          className="app-input md:col-span-1"
          type="email"
          placeholder="test@example.com"
          required
        />
        <button className="btn-primary md:col-span-1" type="submit">
          Send Test Email
        </button>
      </form>
    </section>
  );
}

export default SettingsPage;
