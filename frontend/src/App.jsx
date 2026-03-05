import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout.jsx";
import ProtectedRoute from "./components/common/ProtectedRoute.jsx";
import RoleRoute from "./components/common/RoleRoute.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import SalesPage from "./pages/SalesPage.jsx";
import RegisterBusinessPage from "./pages/RegisterBusinessPage.jsx";
import ProductFormPage from "./pages/ProductFormPage.jsx";
import ReportsPage from "./pages/ReportsPage.jsx";
import AdminSubscriptionPage from "./pages/AdminSubscriptionPage.jsx";
import UsersPage from "./pages/UsersPage.jsx";
import CustomersPage from "./pages/CustomersPage.jsx";
import ActivityLogsPage from "./pages/ActivityLogsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register-business" element={<RegisterBusinessPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          path="/products"
          element={
            <RoleRoute allow={["admin", "manager"]}>
              <ProductsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/products/new"
          element={
            <RoleRoute allow={["admin", "manager"]}>
              <ProductFormPage mode="create" />
            </RoleRoute>
          }
        />
        <Route
          path="/products/:id/edit"
          element={
            <RoleRoute allow={["admin", "manager"]}>
              <ProductFormPage mode="edit" />
            </RoleRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <RoleRoute allow={["admin", "manager", "staff"]}>
              <CustomersPage />
            </RoleRoute>
          }
        />
        <Route
          path="/sales"
          element={
            <RoleRoute allow={["admin", "manager", "staff"]}>
              <SalesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/activity-logs"
          element={
            <RoleRoute allow={["admin", "manager"]}>
              <ActivityLogsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <RoleRoute allow={["admin", "manager", "staff"]}>
              <SettingsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <RoleRoute allow={["admin", "manager"]}>
              <ReportsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/subscription"
          element={
            <RoleRoute allow={["admin"]}>
              <AdminSubscriptionPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RoleRoute allow={["admin"]}>
              <UsersPage />
            </RoleRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
