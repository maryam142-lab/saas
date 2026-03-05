import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

function RoleRoute({ allow, children }) {
  const { user } = useAuth();

  if (!allow.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default RoleRoute;
