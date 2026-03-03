import { Navigate } from "react-router-dom";
import useIsAdmin from "../hooks/useIsAdmin";
import RequireLocation from "./RequireLocation";
import Dashboard from "../pages/Dashboard";

export default function DashboardGate() {
  const { isAdmin, loadingRole } = useIsAdmin();

  if (loadingRole) return null; // atau Loading UI

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <RequireLocation>
      <Dashboard />
    </RequireLocation>
  );
}