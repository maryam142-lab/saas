import { useEffect, useState } from "react";
import { deleteUser, inviteUser, listUsers, updateUserRole } from "../services/user.service";

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [invite, setInvite] = useState({ email: "", role: "staff" });
  const [loading, setLoading] = useState(true);
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await listUsers();
      setUsers(data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load users"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const onInvite = async (event) => {
    event.preventDefault();
    setSubmittingInvite(true);
    setError("");
    setSuccess("");
    try {
      await inviteUser(invite);
      setSuccess("Invite sent successfully");
      setInvite({ email: "", role: "staff" });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send invite"));
    } finally {
      setSubmittingInvite(false);
    }
  };

  const onRoleChange = async (userId, role) => {
    try {
      await updateUserRole(userId, role);
      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update role"));
    }
  };

  const onDeleteUser = async (userId) => {
    if (!window.confirm("Soft delete this user?")) return;
    try {
      await deleteUser(userId);
      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete user"));
    }
  };

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Users & Invites</h1>

      <form onSubmit={onInvite} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <input
          type="email"
          value={invite.email}
          onChange={(event) => setInvite((prev) => ({ ...prev, email: event.target.value }))}
          className="rounded border border-slate-300 px-3 py-2"
          placeholder="user@company.com"
          required
        />
        <select
          value={invite.role}
          onChange={(event) => setInvite((prev) => ({ ...prev, role: event.target.value }))}
          className="rounded border border-slate-300 px-3 py-2"
        >
          <option value="manager">Manager</option>
          <option value="staff">Staff</option>
        </select>
        <button
          type="submit"
          disabled={submittingInvite}
          className="rounded bg-brand-600 px-3 py-2 font-medium text-white disabled:opacity-60"
        >
          {submittingInvite ? "Sending..." : "Send Invite"}
        </button>
      </form>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {success ? <p className="text-sm text-emerald-600">{success}</p> : null}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user._id} className="border-t border-slate-100">
                <td className="px-3 py-2">{user.name}</td>
                <td className="px-3 py-2">{user.email}</td>
                <td className="px-3 py-2">
                  <select
                    value={user.role}
                    onChange={(event) => onRoleChange(user._id, event.target.value)}
                    className="rounded border border-slate-300 px-2 py-1"
                  >
                    <option value="manager">Manager</option>
                    <option value="staff">Staff</option>
                  </select>
                </td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => onDeleteUser(user._id)}
                    className="rounded bg-red-600 px-2 py-1 text-white"
                  >
                    Soft Delete
                  </button>
                </td>
              </tr>
            ))}
            {!loading && users.length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="4">
                  No users found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default UsersPage;

