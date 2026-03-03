import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Link } from "react-router-dom";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

function statusStyle(status) {
  const map = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    approved: "border-blue-200 bg-blue-50 text-blue-700",
    rejected: "border-rose-200 bg-rose-50 text-rose-700",
    canceled: "border-slate-200 bg-slate-50 text-slate-700",
    borrower_returned: "border-purple-200 bg-purple-50 text-purple-700",
    completed: "border-green-200 bg-green-50 text-green-700",
  };
  return map[status] ?? "border-slate-200 bg-white text-slate-700";
}

function TabButton({ active, children, ...props }) {
  return (
    <button className={["rounded-lg px-3 py-2 text-sm font-semibold transition", active ? "bg-brand-primary text-brand-base" : "border border-slate-300 bg-white text-slate-800 hover:bg-brand-accent/30"].join(" ")} {...props}>
      {children}
    </button>
  );
}

function shortId(id) {
  if (!id) return "-";
  return `${id.slice(0, 6)}...${id.slice(-4)}`;
}

export default function AdminPanel() {
  const [tab, setTab] = useState("items"); // items | requests

  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // {type:'error'|'success', text}
  const [actionId, setActionId] = useState(null);

  // id -> full_name
  const [nameMap, setNameMap] = useState({});

  // helper: ambil nama untuk sekumpulan id
  async function loadNames(ids) {
    const unique = [...new Set((ids ?? []).filter(Boolean))];
    if (unique.length === 0) {
      setNameMap({});
      return;
    }

    const { data, error } = await supabase.rpc("get_public_profiles", {
      p_ids: unique,
    });

    if (error) {
      // kalau gagal, jangan bikin halaman error total
      console.log("get_public_profiles error:", error);
      setNameMap({});
      return;
    }

    const map = {};
    (data ?? []).forEach((p) => {
      map[p.id] = p.full_name || "(tanpa nama)";
    });
    setNameMap(map);
  }

  async function loadItems() {
    setLoading(true);
    setNotice(null);

    const { data, error } = await supabase.from("items").select("id,title,is_active,owner_id,created_at").order("created_at", { ascending: false });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setItems([]);
      setNameMap({});
      setLoading(false);
      return;
    }

    const rows = data ?? [];
    setItems(rows);

    // ambil nama owner
    await loadNames(rows.map((x) => x.owner_id));

    setLoading(false);
  }

  async function loadRequests() {
    setLoading(true);
    setNotice(null);

    const { data, error } = await supabase
      .from("borrow_requests")
      .select(
        `
        id,
        item_id,
        borrower_id,
        start_date,
        end_date,
        status,
        created_at,
        items ( id, title, owner_id )
      `,
      )
      .order("created_at", { ascending: false });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setRequests([]);
      setNameMap({});
      setLoading(false);
      return;
    }

    const rows = data ?? [];
    setRequests(rows);

    // ambil nama borrower + owner (opsional tapi berguna)
    const ids = [];
    rows.forEach((r) => {
      if (r.borrower_id) ids.push(r.borrower_id);
      if (r.items?.owner_id) ids.push(r.items.owner_id);
    });
    await loadNames(ids);

    setLoading(false);
  }

  useEffect(() => {
    if (tab === "items") loadItems();
    if (tab === "requests") loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function toggleActive(itemId, nextValue) {
    setActionId(itemId);
    setNotice(null);

    const { error } = await supabase.from("items").update({ is_active: nextValue }).eq("id", itemId);

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    setNotice({
      type: "success",
      text: nextValue ? "Item diaktifkan." : "Item dinonaktifkan.",
    });

    await loadItems();
    setActionId(null);
  }

  const countLabel = useMemo(() => {
    if (tab === "items") return `${items.length} items`;
    return `${requests.length} requests`;
  }, [tab, items.length, requests.length]);

  return (
    <Container>
      <div className="mb-4">
        <Link to="/admin" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali ke dashboard
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
          <p className="mt-1 text-sm text-slate-700">Monitoring transaksi dan moderasi item.</p>
        </div>
        <div className="text-sm text-slate-600">{countLabel}</div>
      </div>

      <div className="mb-4 flex gap-2">
        <TabButton active={tab === "items"} onClick={() => setTab("items")}>
          Items
        </TabButton>
        <TabButton active={tab === "requests"} onClick={() => setTab("requests")}>
          Borrow Requests
        </TabButton>
      </div>

      {notice ? <div className={`mb-4 rounded-lg border px-3 py-2 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{notice.text}</div> : null}

      {loading ? <p className="text-sm text-slate-700">Loading...</p> : null}

      {/* TAB ITEMS */}
      {tab === "items" ? (
        <div className="grid gap-3">
          {items.map((it) => (
            <Card key={it.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-semibold text-slate-900 line-clamp-1">{it.title}</div>

                  <div className="mt-2 text-sm text-slate-700">
                    Owner: <span className="font-semibold text-slate-900">{nameMap[it.owner_id] ?? "(unknown)"}</span>
                  </div>
                </div>

                <span className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${it.is_active ? "border-green-200 bg-green-50 text-green-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
                  {it.is_active ? "active" : "inactive"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {it.is_active ? (
                  <Button type="button" variant="outline" disabled={actionId === it.id} onClick={() => toggleActive(it.id, false)}>
                    {actionId === it.id ? "Memproses..." : "Nonaktifkan"}
                  </Button>
                ) : (
                  <Button type="button" disabled={actionId === it.id} onClick={() => toggleActive(it.id, true)}>
                    {actionId === it.id ? "Memproses..." : "Aktifkan"}
                  </Button>
                )}

                <Link to={`/items/${it.id}`}>
                  <Button type="button" variant="secondary">
                    Lihat detail
                  </Button>
                </Link>
              </div>
            </Card>
          ))}

          {!loading && items.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-700">Belum ada item.</p>
            </Card>
          ) : null}
        </div>
      ) : null}

      {/* TAB REQUESTS */}
      {tab === "requests" ? (
        <div className="grid gap-3">
          {requests.map((r) => (
            <Card key={r.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-semibold text-slate-900 line-clamp-1">{r.items?.title ?? "(item)"}</div>

                  <div className="mt-1 text-sm text-slate-700">
                    {r.start_date} → {r.end_date}
                  </div>

                  <div className="mt-2 text-sm text-slate-700">
                    Borrower: <span className="font-semibold text-slate-900">{nameMap[r.borrower_id] ?? "(unknown)"}</span>
                  </div>

                  {r.items?.owner_id ? (
                    <div className="mt-2 text-xs text-slate-500">
                      Owner: <span className="font-semibold text-slate-900">{nameMap[r.items.owner_id] ?? "(unknown)"}</span>
                    </div>
                  ) : null}
                </div>

                <span className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${statusStyle(r.status)}`}>{r.status}</span>
              </div>
            </Card>
          ))}

          {!loading && requests.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-700">Belum ada request.</p>
            </Card>
          ) : null}
        </div>
      ) : null}
    </Container>
  );
}
