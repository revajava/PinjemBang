import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // {type,text}

  const [stats, setStats] = useState({
    users: 0,
    itemsActive: 0,
    itemsInactive: 0,
    requestsPending: 0,
    requestsCompleted: 0,
  });

  const [pending, setPending] = useState([]); // latest pending requests
  const [nameMap, setNameMap] = useState({}); // borrower_id -> full_name

  useEffect(() => {
    async function load() {
      setLoading(true);
      setNotice(null);

      try {
        // counts
        const [usersRes, itemsActiveRes, itemsInactiveRes, pendingCountRes, completedCountRes] = await Promise.all([
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase.from("items").select("id", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("items").select("id", { count: "exact", head: true }).eq("is_active", false),
          supabase.from("borrow_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
          supabase.from("borrow_requests").select("id", { count: "exact", head: true }).eq("status", "completed"),
        ]);

        // kalau ada error dari salah satu query, lempar
        const anyError = usersRes.error || itemsActiveRes.error || itemsInactiveRes.error || pendingCountRes.error || completedCountRes.error;
        if (anyError) throw anyError;

        setStats({
          users: usersRes.count ?? 0,
          itemsActive: itemsActiveRes.count ?? 0,
          itemsInactive: itemsInactiveRes.count ?? 0,
          requestsPending: pendingCountRes.count ?? 0,
          requestsCompleted: completedCountRes.count ?? 0,
        });

        // latest pending list
        const { data: pendingRows, error: pErr } = await supabase
          .from("borrow_requests")
          .select(
            `
            id,
            start_date,
            end_date,
            borrower_id,
            created_at,
            items ( id, title )
          `,
          )
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(5);

        if (pErr) throw pErr;

        setPending(pendingRows ?? []);

        // borrower names
        const borrowerIds = [...new Set((pendingRows ?? []).map((r) => r.borrower_id).filter(Boolean))];

        if (borrowerIds.length > 0) {
          const { data: names, error: nErr } = await supabase.rpc("get_public_profiles", {
            p_ids: borrowerIds,
          });
          if (nErr) throw nErr;

          const map = {};
          (names ?? []).forEach((p) => (map[p.id] = p.full_name || "(tanpa nama)"));
          setNameMap(map);
        } else {
          setNameMap({});
        }
      } catch (e) {
        setNotice({ type: "error", text: e.message });
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <Container>
      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-brand-primary">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-700">Monitoring & moderasi platform.</p>
      </div>

      {notice ? <div className={`mb-4 rounded-lg border px-3 py-2 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{notice.text}</div> : null}

      {/* Banner */}
      <div className="mb-6 rounded-2xl bg-brand-primary/90 p-6 text-brand-base shadow-lg">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs font-bold tracking-widest text-brand-base/80">ADMIN MODE</div>
            <div className="mt-2 font-serif text-3xl font-extrabold leading-tight">Monitor aktivitas & moderasi item.</div>
            <p className="mt-2 text-sm text-brand-base/90">Admin tidak menggunakan fitur peminjaman—hanya monitoring dan moderasi.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/admin/panel">
              <button className="rounded-lg bg-brand-accent px-5 py-2.5 text-sm font-extrabold text-brand-primary hover:brightness-95">Buka Admin Panel</button>
            </Link>
            <Link to="/items">
              <button className="rounded-lg border border-brand-base/40 px-5 py-2.5 text-sm font-extrabold text-brand-base hover:bg-brand-base/10">Lihat Items Publik</button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card className="bg-white">
          <div className="text-xs font-bold text-slate-600">Users</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-primary">{loading ? "…" : stats.users}</div>
        </Card>

        <Card className="bg-white">
          <div className="text-xs font-bold text-slate-600">Items Active</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-primary">{loading ? "…" : stats.itemsActive}</div>
        </Card>

        <Card className="bg-white">
          <div className="text-xs font-bold text-slate-600">Items Inactive</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-primary">{loading ? "…" : stats.itemsInactive}</div>
        </Card>

        <Card className="bg-white">
          <div className="text-xs font-bold text-slate-600">Requests Pending</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-primary">{loading ? "…" : stats.requestsPending}</div>
        </Card>

        <Card className="bg-white">
          <div className="text-xs font-bold text-slate-600">Requests Completed</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-primary">{loading ? "…" : stats.requestsCompleted}</div>
        </Card>
      </div>

      {/* Latest pending */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="bg-white">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-sm font-extrabold text-slate-900">Pending Requests (Terbaru)</div>
              <div className="mt-1 text-xs text-slate-500">5 permintaan terakhir menunggu persetujuan.</div>
            </div>
            <Link to="/admin/panel">
              <Button variant="outline">Lihat semua</Button>
            </Link>
          </div>

          <div className="mt-4 grid gap-3">
            {pending.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-sm font-bold text-slate-900">{r.items?.title ?? "(item)"}</div>
                <div className="mt-1 text-sm text-slate-700">
                  {r.start_date} → {r.end_date}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Borrower: <span className="font-semibold text-slate-900">{nameMap[r.borrower_id] ?? r.borrower_id}</span>
                </div>
              </div>
            ))}

            {!loading && pending.length === 0 ? <div className="text-sm text-slate-700">Tidak ada pending request.</div> : null}
          </div>
        </Card>

        <Card className="bg-white">
          <div className="text-sm font-extrabold text-slate-900">Quick Actions</div>
          <div className="mt-4 flex flex-col gap-2">
            <Link to="/admin/panel">
              <Button>Moderasi Items / Requests</Button>
            </Link>
            <Link to="/profile">
              <Button variant="outline">Profil (opsional)</Button>
            </Link>
            <Link to="/admin/reports">
              <Button variant="secondary">Reports</Button>
            </Link>
          </div>
          <div className="mt-4 text-xs text-slate-500">Catatan: admin fokus monitor & moderasi.</div>
        </Card>
      </div>
    </Container>
  );
}
