import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";
import { getItemPhotoPublicUrl } from "../lib/storage";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function MyItems() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // {type, text}
  const [actionId, setActionId] = useState(null);

  async function load() {
    if (!user) return;

    setLoading(true);
    setNotice(null);

    const { data, error } = await supabase
      .from("items")
      .select(`
        id,
        title,
        description,
        is_active,
        created_at,
        item_photos(path, position)
      `)
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setRows([]);
    } else {
      setRows(data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function toggleActive(itemId, nextValue) {
    setActionId(itemId);
    setNotice(null);

    const { error } = await supabase
      .from("items")
      .update({ is_active: nextValue })
      .eq("id", itemId);

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    await load();
    setActionId(null);
  }

  async function deleteItem(itemId) {
    if (!user) return;
    const ok = confirm("Hapus item ini? (termasuk foto dan data terkait)");
    if (!ok) return;

    setActionId(itemId);
    setNotice(null);

    try {
      // 1) ambil path foto dari DB
      const { data: photos, error: pErr } = await supabase
        .from("item_photos")
        .select("path")
        .eq("item_id", itemId);

      if (pErr) throw pErr;

      const paths = (photos ?? []).map((x) => x.path).filter(Boolean);

      // 2) hapus file di storage (kalau ada)
      if (paths.length > 0) {
        const { error: sErr } = await supabase.storage
          .from("item-photos")
          .remove(paths);

        if (sErr) throw sErr;
      }

      // 3) hapus item (cascade akan hapus item_photos row)
      const { error: dErr } = await supabase.from("items").delete().eq("id", itemId);
      if (dErr) throw dErr;

      setNotice({ type: "success", text: "Item berhasil dihapus." });
      await load();
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setActionId(null);
    }
  }

  return (
    <Container>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Barang Saya</h1>
          <p className="mt-1 text-sm text-slate-700">
            Kelola barang yang Anda daftarkan.
          </p>
        </div>

        <Link to="/items/new">
          <Button>+ Tambah Barang</Button>
        </Link>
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
        {rows.map((it) => {
          const sortedPhotos = [...(it.item_photos ?? [])].sort(
            (a, b) => a.position - b.position
          );
          const first = sortedPhotos[0];
          const thumbUrl = first?.path ? getItemPhotoPublicUrl(first.path) : null;

          return (
            <Card key={it.id} className="p-0">
              <div className="grid grid-cols-[120px_1fr] gap-3 p-4">
                <div className="h-[90px] w-[120px] overflow-hidden rounded-lg bg-slate-100">
                  {thumbUrl ? (
                    <img src={thumbUrl} alt={it.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                      No photo
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-slate-900 line-clamp-1">
                        <Link to={`/items/${it.id}`} className="hover:underline">
                          {it.title}
                        </Link>
                      </div>
                      {it.description ? (
                        <p className="mt-2 text-sm text-slate-700 line-clamp-2">
                          {it.description}
                        </p>
                      ) : null}
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${
                        it.is_active
                          ? "border-green-200 bg-green-50 text-green-700"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {it.is_active ? "active" : "inactive"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {it.is_active ? (
                      <Button
                        variant="outline"
                        disabled={actionId === it.id}
                        onClick={() => toggleActive(it.id, false)}
                      >
                        {actionId === it.id ? "Memproses..." : "Nonaktifkan"}
                      </Button>
                    ) : (
                      <Button
                        disabled={actionId === it.id}
                        onClick={() => toggleActive(it.id, true)}
                      >
                        {actionId === it.id ? "Memproses..." : "Aktifkan"}
                      </Button>
                    )}

                    <Button
                      variant="danger"
                      disabled={actionId === it.id}
                      onClick={() => deleteItem(it.id)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}

        {!loading && rows.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-700">Anda belum menambahkan barang.</p>
          </Card>
        ) : null}
      </div>
    </Container>
  );
}