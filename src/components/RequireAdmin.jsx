import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthProvider";

export default function RequireAdmin({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function check() {
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!error && data?.role === "admin") setIsAdmin(true);
      setChecking(false);
    }

    if (!authLoading && user) check();
    if (!authLoading && !user) setChecking(false);
  }, [user, authLoading]);

  if (authLoading || checking) return <div style={{ padding: 24 }}>Checking admin...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  return children;
}