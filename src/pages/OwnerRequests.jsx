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

function rupiah(n) {
  const val = Number(n || 0);
  return "Rp " + val.toLocaleString("id-ID");
}

export default function OwnerRequests() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [actionId, setActionId] = useState(null);

  const [unreadMap, setUnreadMap] = useState({});
  const [nameMap, setNameMap] = useState({}); // borrowerId -> full_name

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
        borrower_id,
        deposit_amount,
        deposit_status,
        items!inner ( id, title, owner_id, is_active ),
        reviews ( type, reviewer_id )
      `
      )
      .eq("items.owner_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setRows([]);
      setLoading(false);
      return;
    }

    // HIDE card kalau item nonaktif (sesuai kebijakan Anda)
    const visible = (data ?? []).filter((r) => r.items?.is_active === true);
    setRows(visible);

    // ambil nama borrower dari rows yang terlihat
    const borrowerIds = [...new Set(visible.map((r) => r.borrower_id).filter(Boolean))];
    if (borrowerIds.length > 0) {
      const { data: names, error: nErr } = await supabase.rpc("get_public_profiles", {
        p_ids: borrowerIds,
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

    // unread badge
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

  async function approve(requestId) {
    setActionId(requestId);
    setNotice(null);

    const { error } = await supabase.rpc("approve_borrow_request", {
      p_request_id: requestId,
    });

    if (error) {
      setNotice({
        type: "error",
        text: error.message?.includes("Date conflict")
          ? "Gagal approve: tanggal bentrok dengan peminjaman lain."
          : error.message,
      });
      setActionId(null);
      return;
    }

    setNotice({ type: "success", text: "Request berhasil di-approve." });
    await load();
    setActionId(null);
  }

  async function reject(requestId) {
    setActionId(requestId);
    setNotice(null);

    const { error } = await supabase.rpc("reject_borrow_request", {
      p_request_id: requestId,
    });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    setNotice({ type: "success", text: "Request berhasil ditolak." });
    await load();
    setActionId(null);
  }

  async function complete(requestId) {
    setActionId(requestId);
    setNotice(null);

    const { error } = await supabase.rpc("owner_complete_borrow_request", {
      p_request_id: requestId,
    });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    setNotice({ type: "success", text: "Transaksi selesai (completed)." });
    await load();
    setActionId(null);
  }

  return (
    <Container>
      <div className="mb-4">
        <Link to="/items" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali ke daftar barang
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Permintaan Masuk (Owner)</h1>
        <p className="mt-1 text-sm text-slate-700">
          Kelola permintaan peminjaman untuk barang milik Anda.
        </p>
      </div>

      {notice ? (
        <div
          className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-green-200 bg-green-50 text-green-700"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      {loading ? <p className="text-sm text-slate-700">Loading...</p> : null}

      <div className="grid gap-3">
        {rows.map((r) => {
          const hasOwnerReview = (r.reviews ?? []).some(
            (rv) => rv.type === "owner_to_borrower" && rv.reviewer_id === user?.id
          );

          const hasDeposit = Number(r.deposit_amount || 0) > 0;

          return (
            <Card key={r.id} className="bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-semibold text-slate-900 line-clamp-1">
                    <Link to={`/items/${r.items.id}`} className="hover:underline">
                      {r.items.title}
                    </Link>
                  </div>

                  <div className="mt-1 text-sm text-slate-700">
                    {r.start_date} → {r.end_date}
                  </div>

                  <div className="mt-2 text-xs text-slate-500">
                    Peminjam:{" "}
                    <span className="font-semibold text-slate-900">
                      {nameMap[r.borrower_id] ?? "Loading..."}
                    </span>
                  </div>

                  {hasDeposit ? (
                    <div className="mt-2 text-xs text-slate-500">
                      Deposit:{" "}
                      <span className="font-semibold text-slate-900">
                        {rupiah(r.deposit_amount)}
                      </span>{" "}
                      • Status:{" "}
                      <span className="font-semibold text-slate-900">
                        {r.deposit_status}
                      </span>
                    </div>
                  ) : null}
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${statusStyle(
                    r.status
                  )}`}
                >
                  {r.status}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {/* Approve / Reject */}
                {r.status === "pending" ? (
                  <>
                    <Button disabled={actionId === r.id} onClick={() => approve(r.id)}>
                      {actionId === r.id ? "Memproses..." : "Approve"}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={actionId === r.id}
                      onClick={() => reject(r.id)}
                    >
                      {actionId === r.id ? "Memproses..." : "Reject"}
                    </Button>
                  </>
                ) : null}

                {/* Complete */}
                {r.status === "borrower_returned" ? (
                  <Button
                    variant="secondary"
                    disabled={actionId === r.id}
                    onClick={() => complete(r.id)}
                  >
                    {actionId === r.id ? "Memproses..." : "Konfirmasi selesai"}
                  </Button>
                ) : null}

                {/* Review */}
                {r.status === "completed" && !hasOwnerReview ? (
                  <Link to={`/reviews/new/${r.id}?type=owner_to_borrower`}>
                    <Button variant="secondary" type="button">
                      Beri review peminjam
                    </Button>
                  </Link>
                ) : null}

                {r.status === "completed" && hasOwnerReview ? (
                  <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                    Review terkirim
                  </span>
                ) : null}

                {/* Chat */}
                <Link to={`/requests/${r.id}/chat`} className="relative">
                  <Button variant="outline" type="button">
                    Chat
                  </Button>

                  {(unreadMap[r.id] ?? 0) > 0 ? (
                    <span className="absolute -right-2 -top-2 rounded-full bg-brand-primary px-2 py-0.5 text-xs font-bold text-white">
                      {unreadMap[r.id]}
                    </span>
                  ) : null}
                </Link>
              </div>
            </Card>
          );
        })}

        {!loading && rows.length === 0 ? (
          <Card className="bg-white">
            <p className="text-sm text-slate-700">
              Tidak ada request (atau item terkait sedang dinonaktifkan).
            </p>
          </Card>
        ) : null}
      </div>
    </Container>
  );
}