import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";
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

export default function MyRequests() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // {type, text}
  const [actionId, setActionId] = useState(null);

  const [unreadMap, setUnreadMap] = useState({});
  const [nameMap, setNameMap] = useState({}); // ownerId -> full_name

  async function load() {
    if (!user) return;

    setLoading(true);
    setNotice(null);

    const { data, error } = await supabase
      .from("borrow_requests")
      .select(
        `
        id,
        start_date,
        end_date,
        status,
        created_at,
        items ( id, title, owner_id ),
        reviews ( type, reviewer_id )
        deposit_amount,
        deposit_status,
      `,
      )
      .eq("borrower_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setRows([]);
      setLoading(false);
      return;
    }

    // HIDE: jika item tidak bisa dibaca / nonaktif, relasi items akan null -> card tidak ditampilkan
    const visible = (data ?? []).filter((r) => !!r.items?.id);
    setRows(visible);

    // Nama pemilik (hanya dari rows yang terlihat)
    const ownerIds = [...new Set(visible.map((r) => r.items?.owner_id).filter(Boolean))];
    if (ownerIds.length > 0) {
      const { data: names, error: nErr } = await supabase.rpc("get_public_profiles", {
        p_ids: ownerIds,
      });

      if (!nErr) {
        const map = {};
        (names ?? []).forEach((p) => (map[p.id] = p.full_name || "(tanpa nama)"));
        setNameMap(map);
      } else {
        setNameMap({});
      }
    } else {
      setNameMap({});
    }

    // Unread badge (boleh tetap ambil semua; tapi kita pakai hanya yg visible)
    const { data: ucData } = await supabase.rpc("request_unread_counts");
    const umap = {};
    (ucData ?? []).forEach((x) => {
      umap[x.request_id] = Number(x.unread_count || 0);
    });
    setUnreadMap(umap);

    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function cancelRequest(id) {
    setActionId(id);
    setNotice(null);

    const { error } = await supabase.rpc("cancel_borrow_request", {
      p_request_id: id,
    });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    setNotice({ type: "success", text: "Request berhasil dibatalkan." });
    await load();
    setActionId(null);
  }

  async function markReturned(id) {
    setActionId(id);
    setNotice(null);

    const { error } = await supabase.rpc("borrower_mark_returned", {
      p_request_id: id,
    });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    setNotice({ type: "success", text: "Status diubah menjadi: borrower_returned." });
    await load();
    setActionId(null);
  }

  return (
    <Container>
      <div className="mb-4">
        <Link to="/items" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali cari barang
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Permintaan Peminjaman Saya</h1>
        <p className="mt-1 text-sm text-slate-700">Jika item dinonaktifkan admin, request terkait tidak ditampilkan.</p>
      </div>

      {notice ? <div className={`mb-4 rounded-lg border px-3 py-2 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{notice.text}</div> : null}

      {loading ? <p className="text-sm text-slate-700">Loading...</p> : null}

      <div className="grid gap-3">
        {rows.map((r) => {
          const hasBorrowerReview = (r.reviews ?? []).some((rv) => rv.type === "borrower_to_owner" && rv.reviewer_id === user?.id);

          return (
            <Card key={r.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-semibold text-slate-900 line-clamp-1">
                    {/* aman: items pasti ada karena sudah difilter */}
                    <Link to={`/items/${r.items.id}`} className="hover:underline">
                      {r.items.title}
                    </Link>
                  </div>

                  <div className="mt-1 text-sm text-slate-700">
                    {r.start_date} → {r.end_date}
                  </div>

                  <div className="mt-2 text-xs text-slate-500">
                    Pemilik: <span className="font-semibold text-slate-900">{nameMap[r.items.owner_id] ?? "Loading..."}</span>
                  </div>
                </div>

                <span className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${statusStyle(r.status)}`}>{r.status}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {r.status === "pending" ? (
                  <Button variant="outline" type="button" disabled={actionId === r.id} onClick={() => cancelRequest(r.id)}>
                    {actionId === r.id ? "Memproses..." : "Cancel"}
                  </Button>
                ) : null}

                {r.status === "approved" ? (
                  <Button type="button" disabled={actionId === r.id} onClick={() => markReturned(r.id)}>
                    {actionId === r.id ? "Memproses..." : "Saya sudah mengembalikan"}
                  </Button>
                ) : null}

                {r.status === "completed" && !hasBorrowerReview ? (
                  <Link to={`/reviews/new/${r.id}?type=borrower_to_owner`}>
                    <Button variant="secondary" type="button">
                      Beri review pemilik
                    </Button>
                  </Link>
                ) : null}

                {r.status === "completed" && hasBorrowerReview ? <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">Review terkirim</span> : null}

                <Link to={`/requests/${r.id}/chat`} className="relative">
                  <Button variant="outline" type="button">
                    Chat
                  </Button>

                  {(unreadMap[r.id] ?? 0) > 0 ? <span className="absolute -right-2 -top-2 rounded-full bg-brand-primary px-2 py-0.5 text-xs font-bold text-white">{unreadMap[r.id]}</span> : null}
                </Link>
              </div>
            </Card>
          );
        })}

        {!loading && rows.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-700">Tidak ada request (atau item terkait sedang dinonaktifkan).</p>
          </Card>
        ) : null}
      </div>
    </Container>
  );
}
