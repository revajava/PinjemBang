import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthProvider";
import useIsAdmin from "../hooks/useIsAdmin";

export default function PublicOnly({ children }) {
  const { user, loading } = useAuth();          // pastikan AuthProvider Anda expose loading
  const { isAdmin, loadingRole } = useIsAdmin();

  if (loading || loadingRole) return null;      // atau ganti dengan <div>Loading...</div>

  if (user) {
    return <Navigate to={isAdmin ? "/admin" : "/dashboard"} replace />;
  }

  return children;
}