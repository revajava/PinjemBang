import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { getItemPhotoPublicUrl } from "../lib/storage";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import StarRating from "../components/StarRating";

export default function PublicProfile() {
  const { handle } = useParams();

  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [reviewsOwner, setReviewsOwner] = useState([]); // borrower_to_owner
  const [reviewsBorrower, setReviewsBorrower] = useState([]); // owner_to_borrower

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setErrorMsg("");

      const { data: rid, error: ridErr } = await supabase.rpc("resolve_profile_id", {
        p_handle: handle,
      });

      if (ridErr || !rid) {
        setErrorMsg("User tidak ditemukan.");
        setLoading(false);
        return;
      }

      const userId = rid;

      const [{ data: p, error: pErr }, { data: it, error: iErr }] = await Promise.all([supabase.rpc("public_user_profile", { p_user_id: userId }), supabase.rpc("public_user_items", { p_user_id: userId, p_limit: 12, p_offset: 0 })]);

      if (pErr || iErr) {
        setErrorMsg((pErr || iErr).message);
        setLoading(false);
        return;
      }

      setProfile(p?.[0] ?? null);
      setItems(it ?? []);

      const [{ data: ro }, { data: rb }] = await Promise.all([
        supabase.rpc("public_user_reviews", {
          p_user_id: userId,
          p_type: "borrower_to_owner",
          p_limit: 10,
          p_offset: 0,
        }),
        supabase.rpc("public_user_reviews", {
          p_user_id: userId,
          p_type: "owner_to_borrower",
          p_limit: 10,
          p_offset: 0,
        }),
      ]);

      setReviewsOwner(ro ?? []);
      setReviewsBorrower(rb ?? []);

      setLoading(false);
    }

    load();
  }, [handle]);

  if (loading) {
    return (
      <Container>
        <p className="text-sm text-slate-700">Loading...</p>
      </Container>
    );
  }

  if (errorMsg) {
    return (
      <Container>
        <Card className="bg-white">
          <p className="text-sm text-red-700">Error: {errorMsg}</p>
          <Link to="/items" className="mt-3 inline-block font-semibold text-brand-primary hover:underline">
            ← Kembali
          </Link>
        </Card>
      </Container>
    );
  }

  if (!profile) return null;

  return (
    <Container>
      <div className="mb-4">
        <Link to="/items" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali ke items
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-brand-primary">{profile.full_name}</h1>
        <p className="mt-1 text-sm text-slate-700">{profile.location_text || ""}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-extrabold text-brand-primary">{(profile.reputation_level ?? "newbie").toUpperCase()}</span>
          <span className="rounded-full bg-brand-base px-3 py-1 text-xs font-bold text-brand-primary">{profile.points ?? 0} poin</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="bg-white">
          <div className="text-sm font-extrabold text-slate-900">Rating sebagai pemilik</div>
          <div className="mt-2">
            <StarRating value={profile.owner_avg_rating} count={profile.owner_review_count} />
          </div>
        </Card>

        <Card className="bg-white">
          <div className="text-sm font-extrabold text-slate-900">Rating sebagai peminjam</div>
          <div className="mt-2">
            <StarRating value={profile.borrower_avg_rating} count={profile.borrower_review_count} />
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-3 text-lg font-extrabold text-slate-900">Items</div>
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((it) => {
            const thumbUrl = it.thumb_path ? getItemPhotoPublicUrl(it.thumb_path) : null;
            return (
              <Card key={it.id} className="bg-white p-0">
                <div className="grid grid-cols-[120px_1fr] gap-3 p-4">
                  <div className="h-[90px] w-[120px] overflow-hidden rounded-lg bg-slate-100">
                    {thumbUrl ? <img src={thumbUrl} alt={it.title} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">No photo</div>}
                  </div>

                  <div className="min-w-0">
                    <div className="text-base font-semibold text-slate-900 line-clamp-1">
                      <Link to={`/items/${it.id}`} className="hover:underline">
                        {it.title}
                      </Link>
                    </div>
                    <div className="text-sm text-slate-600">{it.category_name ?? "-"}</div>
                    {it.description ? <p className="mt-2 text-sm text-slate-700 line-clamp-2">{it.description}</p> : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {items.length === 0 ? (
          <Card className="mt-3 bg-white">
            <p className="text-sm text-slate-700">Belum ada item aktif.</p>
          </Card>
        ) : null}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="bg-white">
          <div className="text-sm font-extrabold text-slate-900">Review sebagai pemilik</div>
          <div className="mt-3 grid gap-3">
            {reviewsOwner.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 p-3">
                <div className="text-sm font-bold text-slate-900">
                  {r.reviewer_name} • {r.rating}/5
                </div>
                {r.comment ? <div className="mt-1 text-sm text-slate-700">{r.comment}</div> : null}
              </div>
            ))}
            {reviewsOwner.length === 0 ? <p className="text-sm text-slate-700">Belum ada review.</p> : null}
          </div>
        </Card>

        <Card className="bg-white">
          <div className="text-sm font-extrabold text-slate-900">Review sebagai peminjam</div>
          <div className="mt-3 grid gap-3">
            {reviewsBorrower.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 p-3">
                <div className="text-sm font-bold text-slate-900">
                  {r.reviewer_name} • {r.rating}/5
                </div>
                {r.comment ? <div className="mt-1 text-sm text-slate-700">{r.comment}</div> : null}
              </div>
            ))}
            {reviewsBorrower.length === 0 ? <p className="text-sm text-slate-700">Belum ada review.</p> : null}
          </div>
        </Card>
      </div>
    </Container>
  );
}
