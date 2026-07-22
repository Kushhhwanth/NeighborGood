import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, isVerified } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role))
    return <Navigate to="/login" replace />;
  if (role === "receiver" && !isVerified &&
      !window.location.pathname.includes("pending"))
    return <Navigate to="/pending-approval" replace />;
  return children;
};

export const PublicRoute = ({ children }) => {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return children;
  if (role === "donor")    return <Navigate to="/donor/dashboard"    replace />;
  if (role === "receiver") return <Navigate to="/receiver/dashboard" replace />;
  if (role === "admin")    return <Navigate to="/admin/dashboard"    replace />;
  return children;
};