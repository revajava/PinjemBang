import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Textarea from "../components/ui/Textarea";

const ALLOWED_TYPES = new Set(["borrower_to_owner", "owner_to_borrower"]);

export default function CreateReview() {
  const { requestId } = useParams();
  const [params] = useSearchParams();
  const type = params.get("type");

  const navigate = useNavigate();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null); // {type:'error'|'success', text}

  const title = useMemo(() => {
    if (type === "borrower_to_owner") return "Beri Review Pemilik";
    if (type === "owner_to_borrower") return "Beri Review Peminjam";
    return "Beri Review";
  }, [type]);

  async function submit(e) {
    e.preventDefault();
    setNotice(null);

    if (!type || !ALLOWED_TYPES.has(type)) {
      setNotice({ type: "error", text: "Tipe review tidak valid." });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.rpc("create_review", {
        p_request_id: requestId,
        p_type: type,
        p_rating: Number(rating),
        p_comment: comment,
      });

      if (error) throw error;

      setNotice({ type: "success", text: "Review berhasil dikirim." });

      // arahkan balik sesuai jenisnya
      if (type === "borrower_to_owner") navigate("/requests");
      else navigate("/owner/requests");
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container className="max-w-lg">
      <div className="mb-4">
        <Link to="/dashboard" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-700">
          Request ID: <code className="rounded bg-slate-100 px-1 py-0.5">{requestId}</code>
        </p>
      </div>

      <Card>
        <form onSubmit={submit} className="grid gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-800">Rating</div>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={[
                    "h-10 w-10 rounded-lg border text-sm font-bold transition",
                    rating === n
                      ? "border-brand-primary bg-brand-base/60 text-brand-primary ring-2 ring-brand-primary/20"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-brand-base/40",
                  ].join(" ")}
                  aria-label={`Rating ${n}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">
              Komentar <span className="text-slate-500">(opsional)</span>
            </label>
            <Textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tulis pengalaman Anda..."
            />
          </div>

          {notice ? (
            <div
              className={`rounded-lg border px-3 py-2 text-sm ${
                notice.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-green-200 bg-green-50 text-green-700"
              }`}
            >
              {notice.text}
            </div>
          ) : null}

          <Button disabled={saving} type="submit" className="w-full">
            {saving ? "Menyimpan..." : "Kirim Review"}
          </Button>
        </form>
      </Card>
    </Container>
  );
}