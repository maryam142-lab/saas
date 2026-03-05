import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";

const navItems = [
  { label: "Dashboard", to: "/dashboard", roles: ["admin", "manager", "staff"], icon: "DB" },
  { label: "Products", to: "/products", roles: ["admin", "manager"], icon: "PR" },
  { label: "Sales", to: "/sales", roles: ["admin", "manager", "staff"], icon: "SL" },
  { label: "Customers", to: "/customers", roles: ["admin", "manager", "staff"], icon: "CU" },
  { label: "Reports", to: "/reports", roles: ["admin", "manager"], icon: "RP" },
  { label: "Activity Logs", to: "/activity-logs", roles: ["admin", "manager"], icon: "LG" },
  { label: "Subscription Plans", to: "/admin/subscription", roles: ["admin"], icon: "PL" },
  { label: "Settings", to: "/settings", roles: ["admin", "manager", "staff"], icon: "ST" },
  { label: "Users", to: "/admin/users", roles: ["admin"], icon: "US" },
];

function AppLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [search, setSearch] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const visibleNavItems = useMemo(
    () => navItems.filter((item) => item.roles.includes(user?.role)),
    [user?.role]
  );

  const initials = String(user?.name || "User")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const closeMobileSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="min-h-screen">
      <aside
        className={`fixed left-0 top-0 z-30 h-screen w-60 transform bg-slate-900 text-white transition-transform duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-16 items-center border-b border-slate-700 px-4">
          <Link to="/dashboard" className="text-lg font-bold tracking-wide text-white">
            Stock SaaS
          </Link>
        </div>

        <nav className="flex h-[calc(100vh-64px)] flex-col justify-between p-3">
          <div className="space-y-1">
            {visibleNavItems.map((item) => {
              if (!item.to) {
                return (
                  <span
                    key={item.label}
                    className="flex cursor-not-allowed items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400"
                    title="Coming soon"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-700 text-[10px] font-semibold">
                      {item.icon}
                    </span>
                    {item.label}
                  </span>
                );
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={closeMobileSidebar}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                      isActive ? "bg-blue-600 font-semibold text-white" : "text-slate-100 hover:bg-slate-800"
                    }`
                  }
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-700 text-[10px] font-semibold">
                    {item.icon}
                  </span>
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-200 transition hover:bg-slate-800 hover:text-red-100"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-red-900/50 text-[10px] font-semibold">
              LO
            </span>
            Logout
          </button>
        </nav>
      </aside>

      {isSidebarOpen ? (
        <button
          className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          onClick={closeMobileSidebar}
          aria-label="Close sidebar"
        />
      ) : null}

      <div className="lg:ml-60">
        <header className="sticky top-0 z-10 h-[60px] border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-full items-center justify-between px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                className="btn-muted px-2 py-1 lg:hidden"
                aria-label="Toggle sidebar"
              >
                Menu
              </button>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products, sales, reports..."
                className="app-input w-56 md:w-80"
              />
            </div>

            <div className="flex items-center gap-3">
              <button className="btn-muted px-3 py-2">Alerts</button>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {initials}
                </span>
                <div className="pr-1">
                  <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
                  <p className="text-[11px] uppercase tracking-wide text-slate-500">{user?.role}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="animate-[fadein_0.35s_ease] p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
