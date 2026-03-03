import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";

export default function useIsAdmin() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingRole, setLoadingRole] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadRole() {
      setLoadingRole(true);
      setIsAdmin(false);

      if (!user) {
        if (active) setLoadingRole(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (!error && data?.role === "admin") setIsAdmin(true);
      setLoadingRole(false);
    }

    loadRole();
    return () => {
      active = false;
    };
  }, [user]);

  return { isAdmin, loadingRole };
}