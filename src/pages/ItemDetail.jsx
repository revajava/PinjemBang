import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { getItemPhotoPublicUrl } from "../lib/storage";
import { useAuth } from "../components/AuthProvider";
import DateRangePicker from "../components/DateRangePicker";
import useIsAdmin from "../hooks/useIsAdmin";
import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

function parseDate(dateStr) {
  return new Date(dateStr + "T00:00:00");
}

function toISODate(d) {
  if (!d) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function startOfToday() {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart;
}

function Stars({ value = 0 }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const rounded = Math.round(v * 2) / 2; // 0.5 step

  return (
    <div className="flex items-center gap-0.5" aria-label={`Rating ${rounded} dari 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        const starIndex = i + 1;
        const full = rounded >= starIndex;
        const half = !full && rounded >= starIndex - 0.5;

        if (full) {
          return (
            <span key={i} className="text-brand-accent text-lg leading-none">
              ★
            </span>
          );
        }
        if (half) {
          // half star dengan trik gradient text
          return (
            <span
              key={i}
              className="text-lg leading-none text-transparent bg-clip-text"
              style={{
                backgroundImage: "linear-gradient(90deg, #E1D9BC 50%, #CBD5E1 50%)",
              }}
            >
              ★
            </span>
          );
        }
        return (
          <span key={i} className="text-slate-300 text-lg leading-none">
            ★
          </span>
        );
      })}
    </div>
  );
}

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [booked, setBooked] = useState([]); // approved + borrower_returned
  const [bookedLoading, setBookedLoading] = useState(false);

  const [payOpen, setPayOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState(null);
  // { startDate, endDate } yang akan dipakai setelah "bayar"

  // date range picker
  const [range, setRange] = useState(undefined); // {from: Date, to: Date}

  // submit state
  const [requesting, setRequesting] = useState(false);
  const [reqNotice, setReqNotice] = useState(null); // {type:'error'|'success', text}
  const { isAdmin, loadingRole } = useIsAdmin();

  const [canReport, setCanReport] = useState(false);
  const [checkingCanReport, setCheckingCanReport] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [itemRating, setItemRating] = useState({ avg: 0, count: 0 });
  const [itemReviews, setItemReviews] = useState([]);

  const [canReviewItem, setCanReviewItem] = useState(false);
  const [reviewRequestId, setReviewRequestId] = useState(null);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  async function payDummyAndCreateRequest() {
    if (!pendingPayload || !item || !user) return;

    setRequesting(true);
    setReqNotice(null);

    try {
      const { error } = await supabase.from("borrow_requests").insert({
        item_id: item.id,
        borrower_id: user.id,
        start_date: pendingPayload.startDate,
        end_date: pendingPayload.endDate,
        status: "pending",

        // wajib untuk item yang ada deposit (sesuai policy insert yang Anda buat)
        deposit_status: "pending",
        deposit_paid_at: new Date().toISOString(),
      });

      if (error) throw error;

      setPayOpen(false);
      setPendingPayload(null);
      setRange(undefined);

      setReqNotice({
        type: "success",
        text: "Pembayaran dummy berhasil. Request dibuat (pending).",
      });
    } catch (e) {
      setReqNotice({ type: "error", text: e.message });
    } finally {
      setRequesting(false);
    }
  }

  const disabledDays = useMemo(() => {
    return [
      { before: startOfToday() },
      ...(booked ?? []).map((b) => ({
        from: parseDate(b.start_date),
        to: parseDate(b.end_date),
      })),
    ];
  }, [booked]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setErrorMsg("");
      setReqNotice(null);

      const { data, error } = await supabase
        .from("items")
        .select(
          `
          id,
          owner_id,
          deposit_amount,
          title,
          description,
          condition_text,
          location_text,
          created_at,
          categories(name),
          item_photos(path, position)
        `,
        )
        .eq("id", id)
        .single();

      if (error) {
        setErrorMsg(error.message);
        setItem(null);
        setLoading(false);
        return;
      }

      setItem(data);
      setActiveIndex(0);
      setLoading(false);

      // reset pilihan tanggal saat pindah item / user berubah
      setRange(undefined);

      setCanReport(false);

      // hanya user login dan bukan owner yang boleh dapat opsi report
      if (user && data?.owner_id !== user.id) {
        const { data: doneRows, error: doneErr } = await supabase.from("borrow_requests").select("id").eq("item_id", id).eq("borrower_id", user.id).eq("status", "completed").limit(1);

        if (!doneErr) setCanReport((doneRows ?? []).length > 0);
      }

      // booked ranges hanya untuk user login
      if (!user) {
        setBooked([]);
        setBookedLoading(false);
        return;
      }

      setBookedLoading(true);
      const { data: brData, error: brError } = await supabase.from("borrow_requests").select("start_date,end_date,status").eq("item_id", id).in("status", ["approved", "borrower_returned"]).order("start_date", { ascending: true });

      if (brError) setBooked([]);
      else setBooked(brData ?? []);

      setBookedLoading(false);
    }

    load();
  }, [id, user]);

  useEffect(() => {
    async function loadOwnerName() {
      if (!item?.owner_id) return;

      const { data, error } = await supabase.rpc("get_public_profiles", {
        p_ids: [item.owner_id],
      });

      if (error) {
        setOwnerName("");
        return;
      }

      const row = data?.[0];
      setOwnerName(row?.full_name ?? "");
    }

    loadOwnerName();
  }, [item?.owner_id]);

  useEffect(() => {
    async function loadItemReviews() {
      if (!id) return;

      const [{ data: rt }, { data: rv }] = await Promise.all([supabase.rpc("item_rating", { p_item_id: id }), supabase.rpc("public_item_reviews", { p_item_id: id, p_limit: 10, p_offset: 0 })]);

      if (rt?.[0]) setItemRating({ avg: rt[0].avg_rating, count: rt[0].review_count });
      setItemReviews(rv ?? []);
    }

    loadItemReviews();
  }, [id]);

  useEffect(() => {
    async function checkCanReview() {
      setCanReviewItem(false);
      setReviewRequestId(null);

      if (!user || !id) return;
      if (!item || user.id === item.owner_id) return;

      // cari 1 request completed untuk item ini
      const { data: br, error: brErr } = await supabase.from("borrow_requests").select("id").eq("item_id", id).eq("borrower_id", user.id).eq("status", "completed").order("completed_at", { ascending: false }).limit(1);

      if (brErr || !br?.[0]) return;

      const reqId = br[0].id;

      // cek sudah pernah review item belum (unique request_id)
      const { data: ir } = await supabase.from("item_reviews").select("id").eq("request_id", reqId).limit(1);

      if ((ir ?? []).length === 0) {
        setCanReviewItem(true);
        setReviewRequestId(reqId);
      }
    }

    checkCanReview();
  }, [user, id, item]);

  async function submitItemReview() {
    if (!reviewRequestId) return;

    setReviewSaving(true);
    try {
      const { error } = await supabase.rpc("create_item_review", {
        p_request_id: reviewRequestId,
        p_rating: Number(reviewStars),
        p_comment: reviewComment,
      });
      if (error) throw error;

      setReviewOpen(false);
      setReviewComment("");
      setCanReviewItem(false);

      // reload list & rating
      const [{ data: rt }, { data: rv }] = await Promise.all([supabase.rpc("item_rating", { p_item_id: id }), supabase.rpc("public_item_reviews", { p_item_id: id, p_limit: 10, p_offset: 0 })]);

      if (rt?.[0]) setItemRating({ avg: rt[0].avg_rating, count: rt[0].review_count });
      setItemReviews(rv ?? []);
    } finally {
      setReviewSaving(false);
    }
  }

  const photos = useMemo(() => {
    const arr = item?.item_photos ? [...item.item_photos] : [];
    arr.sort((a, b) => a.position - b.position);
    return arr.map((p) => ({ ...p, url: getItemPhotoPublicUrl(p.path) }));
  }, [item]);

  const activePhoto = photos[activeIndex];

  async function submitBorrowRequest(e) {
    e.preventDefault();
    setReqNotice(null);

    if (!user) {
      setReqNotice({ type: "error", text: "Silakan login dulu." });
      return;
    }
    if (!item) return;

    if (user.id === item.owner_id) {
      setReqNotice({ type: "error", text: "Anda adalah pemilik barang ini." });
      return;
    }

    if (!range?.from || !range?.to) {
      setReqNotice({
        type: "error",
        text: "Silakan pilih rentang tanggal (mulai & selesai).",
      });
      return;
    }

    const startDate = toISODate(range.from);
    const endDate = toISODate(range.to);

    // validasi overlap (UX) terhadap booked
    for (const b of booked) {
      const bs = parseDate(b.start_date);
      const be = parseDate(b.end_date);
      if (overlaps(range.from, range.to, bs, be)) {
        setReqNotice({
          type: "error",
          text: `Tanggal tidak tersedia (terbooking ${b.start_date} → ${b.end_date}).`,
        });
        return;
      }
    }

    if ((item.deposit_amount ?? 0) > 0) {
      setPendingPayload({ startDate, endDate });
      setPayOpen(true);
      return;
    }

    setRequesting(true);
    try {
      const { error } = await supabase.from("borrow_requests").insert({
        item_id: item.id,
        borrower_id: user.id,
        start_date: startDate,
        end_date: endDate,
        status: "pending",
        deposit_status: "none",
      });

      if (error) throw error;

      setReqNotice({
        type: "success",
        text: "Permintaan berhasil dikirim (status: pending).",
      });
      setRange(undefined);
    } catch (err) {
      setReqNotice({ type: "error", text: err.message });
    } finally {
      setRequesting(false);
    }
  }

  if (loading) {
    return (
      <Container>
        <div className="text-sm text-slate-700">Loading...</div>
      </Container>
    );
  }

  if (errorMsg) {
    return (
      <Container>
        <Card>
          <p className="text-sm text-red-700">Error: {errorMsg}</p>
          <Link to="/items" className="mt-3 inline-block font-semibold text-brand-primary hover:underline">
            ← Kembali
          </Link>
        </Card>
      </Container>
    );
  }

  if (!item) return null;

  const isOwner = user?.id === item.owner_id;

  return (
    <Container>
      {payOpen ? (
        <div className="fixed inset-0 z-[3000]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPayOpen(false)} />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
              <div className="border-b border-slate-200 p-4">
                <div className="text-lg font-extrabold text-slate-900">Pembayaran Deposit (Dummy)</div>
                <div className="mt-1 text-sm text-slate-600">Deposit akan dikembalikan otomatis jika request ditolak atau dibatalkan.</div>
              </div>

              <div className="p-4">
                <div className="rounded-xl bg-brand-base p-3 text-sm text-slate-800">
                  Total deposit: <span className="font-extrabold text-brand-primary">Rp {Number(item.deposit_amount || 0).toLocaleString("id-ID")}</span>
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
                    onClick={() => {
                      setPayOpen(false);
                      setPendingPayload(null);
                    }}
                    disabled={requesting}
                  >
                    Batal
                  </button>

                  <button type="button" className="rounded-lg bg-brand-secondary px-4 py-2 text-sm font-extrabold text-brand-base hover:brightness-95 disabled:opacity-60" onClick={payDummyAndCreateRequest} disabled={requesting}>
                    {requesting ? "Memproses..." : "Bayar (Dummy) & Ajukan"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{item.title}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {/* Badge kategori */}
          <span className="inline-flex items-center rounded-full bg-brand-accent/70 px-3 py-1 text-xs font-extrabold text-brand-primary">{item.categories?.name ?? "-"}</span>

          <span className="text-slate-400">•</span>

          <div className="text-xs text-slate-600">
            Pemilik:{" "}
            <Link to={`/u/${item.owner_id}`} className="font-extrabold text-brand-secondary hover:text-brand-primary hover:underline underline-offset-4">
              {ownerName || "Lihat profil"}
            </Link>
          </div>

          {/* Opsional: kalau mau tampilkan deposit juga (kalau ada) */}
          {Number(item.deposit_amount || 0) > 0 ? (
            <>
              <span className="text-slate-400">•</span>
              <span className="text-xs font-semibold text-slate-600">
                Deposit: <span className="font-extrabold text-slate-900">Rp {Number(item.deposit_amount).toLocaleString("id-ID")}</span>
              </span>
            </>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.9fr]">
        {/* Kiri */}
        <div className="grid gap-4">
          <Card className="p-0">
            <div className="p-4">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <div className="relative w-full" style={{ aspectRatio: "16/10" }}>
                  {activePhoto ? <img src={activePhoto.url} alt="foto barang" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">Tidak ada foto</div>}
                </div>
              </div>

              {photos.length > 1 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {photos.map((p, idx) => (
                    <button
                      key={p.path}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`h-16 w-20 overflow-hidden rounded-lg border bg-white ${idx === activeIndex ? "border-brand-primary ring-2 ring-brand-primary/20" : "border-slate-200 hover:border-slate-300"}`}
                      title={`Foto ${idx + 1}`}
                    >
                      <img src={p.url} alt={`thumb ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </Card>

          <Card>
            <div className="grid gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-800">Deskripsi</div>
                <p className="mt-1 text-sm text-slate-700">{item.description || "-"}</p>
              </div>

              <div>
                <div className="text-sm font-semibold text-slate-800">Kondisi / aturan pinjam</div>
                <p className="mt-1 text-sm text-slate-700">{item.condition_text || "-"}</p>
              </div>

              <div>
                <div className="text-sm font-semibold text-slate-800">Lokasi</div>
                <p className="mt-1 text-sm text-slate-700">{item.location_text || "-"}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Kanan */}
        <div className="grid gap-4">
          {loadingRole ? (
            <Card>
              <p className="text-sm text-slate-700">Loading...</p>
            </Card>
          ) : isAdmin ? null : (
            <Card>
              <h2 className="text-lg font-bold text-slate-900">Ajukan Peminjaman</h2>
              <p className="mt-1 text-sm text-slate-600">Pilih rentang tanggal.</p>

              <div className="mt-4">
                {!user ? (
                  <p className="text-sm text-slate-700">
                    Silakan{" "}
                    <Link to="/login" className="font-semibold text-brand-primary hover:underline">
                      login
                    </Link>{" "}
                    untuk mengajukan peminjaman.
                  </p>
                ) : isOwner ? (
                  <p className="text-sm text-slate-700">
                    Anda adalah <b>pemilik</b> barang ini.
                  </p>
                ) : (
                  <form onSubmit={submitBorrowRequest} className="grid gap-3">
                    <DateRangePicker value={range} onChange={setRange} disabled={disabledDays} />

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                        Mulai: <b>{range?.from ? toISODate(range.from) : "-"}</b>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                        Selesai: <b>{range?.to ? toISODate(range.to) : "-"}</b>
                      </div>
                    </div>

                    {reqNotice ? <div className={`rounded-lg border px-3 py-2 text-sm ${reqNotice.type === "success" ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-700"}`}>{reqNotice.text}</div> : null}
                    <Button disabled={requesting || bookedLoading} type="submit" className="w-full">
                      {requesting ? "Mengirim..." : "Ajukan"}
                    </Button>

                    {canReport ? (
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Ada masalah dengan item ini?</span>
                        <Link to={`/report/item/${item.id}`} className="font-semibold text-red-700 hover:underline">
                          Laporkan
                        </Link>
                      </div>
                    ) : null}

                    {bookedLoading ? <p className="text-xs text-slate-500">Memuat jadwal...</p> : null}
                  </form>
                )}
              </div>
            </Card>
          )}
          <Card>
            <h2 className="text-lg font-bold text-slate-900">Ketersediaan</h2>
            <p className="mt-1 text-sm text-slate-600">Jadwal terbooking.</p>

            <div className="mt-3">
              {!user ? (
                <p className="text-sm text-slate-700">Login untuk melihat tanggal yang sudah terbooking.</p>
              ) : bookedLoading ? (
                <p className="text-sm text-slate-700">Memuat jadwal...</p>
              ) : booked.length === 0 ? (
                <p className="text-sm text-slate-700">Tidak ada jadwal terbooking.</p>
              ) : (
                <ul className="space-y-2">
                  {booked.map((b, idx) => (
                    <li key={idx} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                      <span className="font-semibold text-slate-900">{b.start_date}</span> → <span className="font-semibold text-slate-900">{b.end_date}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card>
  <div className="flex items-start justify-between gap-3">
    <div>
      <div className="flex items-center gap-3">
        <div className="text-lg font-extrabold text-slate-900">Rating Barang</div>

        {/* Bintang rata-rata */}
        <Stars value={itemRating.avg} />
      </div>

      <div className="mt-1 text-sm text-slate-600">
        {itemRating.count > 0
          ? `${itemRating.avg}/5 (${itemRating.count} ulasan)`
          : "Belum ada ulasan"}
      </div>
    </div>

    {canReviewItem ? (
      <Button variant="secondary" type="button" onClick={() => setReviewOpen(true)}>
        Tulis review
      </Button>
    ) : null}
  </div>

            <div className="mt-4 grid gap-3">
              {itemReviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-sm font-extrabold text-slate-900">
                    {r.reviewer_name} • {r.rating}/5
                  </div>
                  {r.comment ? <div className="mt-1 text-sm text-slate-700">{r.comment}</div> : null}
                  <div className="mt-1 text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</div>
                </div>
              ))}

              {itemReviews.length === 0 ? <div className="text-sm text-slate-700">Belum ada review untuk item ini.</div> : null}
            </div>
          </Card>
        </div>
      </div>

      {reviewOpen ? (
  <div className="fixed inset-0 z-[3000]">
    <div className="absolute inset-0 bg-black/50" onClick={() => !reviewSaving && setReviewOpen(false)} />
    <div className="absolute inset-0 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="border-b border-slate-200 p-4">
          <div className="text-lg font-extrabold text-slate-900">Review Barang</div>
          <div className="mt-1 text-sm text-slate-600">Beri rating dan komentar singkat.</div>
        </div>

        <div className="p-4 grid gap-4">
          <div>
            <div className="text-sm font-bold text-slate-800">Rating</div>
            <div className="mt-2 flex gap-2">
              {[1,2,3,4,5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewStars(n)}
                  className={[
                    "h-10 w-10 rounded-lg border text-sm font-extrabold",
                    reviewStars === n
                      ? "border-brand-primary bg-brand-accent/60 text-brand-primary"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-brand-base/40",
                  ].join(" ")}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold text-slate-800">Komentar (opsional)</div>
            <textarea
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-primary/20"
              placeholder="Contoh: Barang masih bagus, lengkap, bersih..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold"
              onClick={() => setReviewOpen(false)}
              disabled={reviewSaving}
            >
              Batal
            </button>
            <button
              type="button"
              className="rounded-lg bg-brand-secondary px-4 py-2 text-sm font-extrabold text-brand-base disabled:opacity-60"
              onClick={submitItemReview}
              disabled={reviewSaving}
            >
              {reviewSaving ? "Menyimpan..." : "Kirim"}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
) : null}
    </Container>
  );
}
