import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Textarea from "../components/ui/Textarea";
import Input from "../components/ui/Input";

export default function ReportItem() {
  const { id } = useParams(); // item id
  const { user } = useAuth();
  const navigate = useNavigate();

  const [itemTitle, setItemTitle] = useState("");
  const [reason, setReason] = useState("Deskripsi tidak sesuai");
  const [details, setDetails] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null); // {type,text}

  useEffect(() => {
    async function loadItem() {
      setLoading(true);
      setNotice(null);

      const { data, error } = await supabase
        .from("items")
        .select("id,title")
        .eq("id", id)
        .single();

      if (error) {
        setNotice({ type: "error", text: error.message });
        setItemTitle("");
      } else {
        setItemTitle(data?.title ?? "");
      }

      setLoading(false);
    }

    loadItem();
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    setNotice(null);

    if (!user) {
      setNotice({ type: "error", text: "Silakan login terlebih dahulu." });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("reports").insert({
        reporter_id: user.id,
        target_type: "item",
        item_id: id,
        reason,
        details: details.trim() ? details.trim() : null,
      });

      if (error) throw error;

      setNotice({ type: "success", text: "Laporan berhasil dikirim. Terima kasih." });
      setTimeout(() => navigate(`/items/${id}`), 700);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container className="max-w-2xl">
      <div className="mb-4">
        <Link to={`/items/${id}`} className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali ke item
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-brand-primary">Laporkan Item</h1>
        <p className="mt-1 text-sm text-slate-700">
          Laporkan masalah pada item agar admin bisa menindaklanjuti.
        </p>
      </div>

      <Card className="bg-white">
        {loading ? (
          <p className="text-sm text-slate-700">Loading...</p>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-1">
              <label className="text-sm font-bold text-slate-800">Item</label>
              <Input value={itemTitle || "(item)"} disabled />
            </div>

            <div className="grid gap-1">
              <label className="text-sm font-bold text-slate-800">Alasan</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-primary/20"
              >
                <option>Deskripsi tidak sesuai</option>
                <option>Barang berbahaya / dilarang</option>
                <option>Penipuan / spam</option>
                <option>Pelanggaran aturan komunitas</option>
                <option>Lainnya</option>
              </select>
            </div>

            <div className="grid gap-1">
              <label className="text-sm font-bold text-slate-800">
                Detail <span className="text-slate-500">(opsional)</span>
              </label>
              <Textarea
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Jelaskan detail laporan..."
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

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Mengirim..." : "Kirim Laporan"}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </Container>
  );
}