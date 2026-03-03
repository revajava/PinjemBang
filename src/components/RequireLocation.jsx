import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthProvider";

export default function RequireLocation({ children }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hasLocation, setHasLocation] = useState(false);

  useEffect(() => {
    async function check() {
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("location")
        .eq("id", user.id)
        .single();

      if (error) {
        // kalau error, kita anggap belum lengkap agar aman
        setHasLocation(false);
        setLoading(false);
        return;
      }

      setHasLocation(!!data.location);
      setLoading(false);
    }

    check();
  }, [user]);

  if (loading) return <div style={{ padding: 24 }}>Checking profile...</div>;
  if (!hasLocation) return <Navigate to="/complete-profile" replace />;

  return children;
}