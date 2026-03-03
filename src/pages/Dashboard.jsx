import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? "";
  const b = parts[1]?.[0] ?? "";
  return (a + b).toUpperCase() || "U";
}

export default function Dashboard() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [counts, setCounts] = useState({
    myItems: 0,
    myRequests: 0,
    incomingRequests: 0,
  });
  const [loadingCounts, setLoadingCounts] = useState(true);

  const [notice, setNotice] = useState(null); // {type:'error'|'success', text}

  useEffect(() => {
    async function loadProfile() {
      if (!user) return;

      setLoadingProfile(true);
      setNotice(null);

      const { data, error } = await supabase.from("profiles").select("id, full_name, role, location_text, location, points, reputation_level, completed_borrows").eq("id", user.id).single();

      if (error) {
        setNotice({ type: "error", text: error.message });
        setProfile(null);
      } else {
        setProfile(data);
      }

      setLoadingProfile(false);
    }

    loadProfile();
  }, [user]);

  useEffect(() => {
    async function loadCounts() {
      if (!user) return;

      setLoadingCounts(true);

      try {
        // 1) jumlah barang milik saya
        const { count: myItemsCount, error: e1 } = await supabase.from("items").select("id", { count: "exact", head: true }).eq("owner_id", user.id);

        if (e1) throw e1;

        // 2) jumlah request yang saya ajukan
        const { count: myRequestsCount, error: e2 } = await supabase.from("borrow_requests").select("id", { count: "exact", head: true }).eq("borrower_id", user.id);

        if (e2) throw e2;

        // 3) request masuk untuk barang saya (owner)
        const { count: incomingCount, error: e3 } = await supabase.from("borrow_requests").select("id, items!inner(owner_id)", { count: "exact", head: true }).eq("items.owner_id", user.id);

        if (e3) throw e3;

        setCounts({
          myItems: myItemsCount ?? 0,
          myRequests: myRequestsCount ?? 0,
          incomingRequests: incomingCount ?? 0,
        });
      } catch (err) {
        setNotice({ type: "error", text: err.message });
      } finally {
        setLoadingCounts(false);
      }
    }

    loadCounts();
  }, [user]);

  const name = profile?.full_name || user?.email || "Pengguna";
  const needsLocation = profile && !profile.location;

  return (
    <Container>
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-brand-primary">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-700">
          Selamat datang, <span className="font-semibold">{name}</span>
        </p>
      </div>

      {notice ? <div className={`mb-4 rounded-lg border px-3 py-2 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{notice.text}</div> : null}

      {/* Banner (mirip style hero kecil) */}
      <div className="mb-6 rounded-2xl bg-brand-primary/90 p-6 text-brand-base shadow-lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-widest text-brand-base/80">PINJEMBANG</div>
            <div className="mt-2 font-serif text-3xl font-extrabold leading-tight md:text-4xl">Pinjam barang komunitas, hemat & berbagi.</div>
            <p className="mt-2 text-sm text-brand-base/90">Cari barang terdekat, atur jadwal, chat untuk koordinasi, dan selesaikan transaksi dengan jelas.</p>

            {needsLocation ? <div className="mt-3 text-sm font-semibold text-brand-accent">Lengkapi lokasi profil dulu agar fitur pencarian peta optimal.</div> : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/search">
              <button className="rounded-lg bg-brand-accent px-5 py-2.5 text-sm font-extrabold text-brand-primary hover:brightness-95">Cari Barang</button>
            </Link>
            <Link to="/items/new">
              <button className="rounded-lg bg-brand-secondary px-5 py-2.5 text-sm font-extrabold text-brand-base hover:brightness-95">Tambah Barang</button>
            </Link>
            <Link to="/complete-profile">
              <button className="rounded-lg border border-brand-base/40 px-5 py-2.5 text-sm font-extrabold text-brand-base hover:bg-brand-base/10">Profil & Lokasi</button>
            </Link>
          </div>
        </div>
      </div>

      {/* Layout utama */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        {/* Profile Card */}
        <Card className="bg-white">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-accent text-brand-primary font-extrabold">{initials(profile?.full_name)}</div>

            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900 line-clamp-1">{profile?.full_name || "(Nama belum diisi)"}</div>
              <div className="mt-1 text-xs text-slate-500 line-clamp-1">{user?.email}</div>

              <div className="mt-3 text-sm text-slate-700">
                <div>
                  Lokasi: <span className="font-semibold">{profile?.location_text || (profile?.location ? "Tersimpan" : "-")}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-extrabold text-brand-primary">{(profile?.reputation_level ?? "newbie").toUpperCase()}</span>

                <span className="rounded-full bg-brand-base px-3 py-1 text-xs font-bold text-brand-primary">{profile?.points ?? 0} poin</span>

                <span className="rounded-full bg-brand-base px-3 py-1 text-xs font-bold text-brand-primary">{profile?.completed_borrows ?? 0} selesai</span>
              </div>

              <div className="mt-4">
                <Link to="/profile">
                  <Button variant="outline">Ubah Profil</Button>
                </Link>
              </div>
            </div>
          </div>

          {loadingProfile ? <div className="mt-4 text-sm text-slate-600">Loading profile...</div> : null}
        </Card>

        {/* Stats + Shortcuts */}
        <div className="grid gap-4">
          <Card className="bg-white">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-sm font-extrabold text-slate-900">Ringkasan</div>
                <div className="mt-1 text-xs text-slate-500">Statistik sederhana akun Anda.</div>
              </div>
              {loadingCounts ? <div className="text-xs text-slate-500">Loading...</div> : null}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-brand-base p-3">
                <div className="text-xs font-bold text-slate-600">Barang saya</div>
                <div className="mt-1 text-2xl font-extrabold text-brand-primary">{counts.myItems}</div>
              </div>

              <div className="rounded-xl bg-brand-base p-3">
                <div className="text-xs font-bold text-slate-600">Request saya</div>
                <div className="mt-1 text-2xl font-extrabold text-brand-primary">{counts.myRequests}</div>
              </div>

              <div className="rounded-xl bg-brand-base p-3">
                <div className="text-xs font-bold text-slate-600">Request masuk</div>
                <div className="mt-1 text-2xl font-extrabold text-brand-primary">{counts.incomingRequests}</div>
              </div>
            </div>
          </Card>

          <Card className="bg-white">
            <div className="text-sm font-extrabold text-slate-900">Aksi Cepat</div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/items">
                <Button variant="outline">Lihat Items</Button>
              </Link>
              <Link to="/my-items">
                <Button variant="outline">My Items</Button>
              </Link>
              <Link to="/requests">
                <Button>My Requests</Button>
              </Link>
              <Link to="/owner/requests">
                <Button variant="secondary">Owner Requests</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  );
}
