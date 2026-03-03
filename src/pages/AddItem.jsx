import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";
import { useNavigate, Link } from "react-router-dom";
import MapPicker from "../components/MapPicker";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Textarea from "../components/ui/Textarea";

function getExt(filename) {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "jpg";
}

function safeUUID() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function uploadPhotos({ userId, itemId, files }) {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const position = i + 1;
    const ext = getExt(file.name);
    const filename = `${position}-${safeUUID()}.${ext}`;
    const path = `${userId}/${itemId}/${filename}`;

    const { error: uploadError } = await supabase.storage.from("item-photos").upload(path, file, { upsert: false, contentType: file.type });

    if (uploadError) throw uploadError;

    const { error: dbError } = await supabase.from("item_photos").insert({
      item_id: itemId,
      path,
      position,
    });

    if (dbError) throw dbError;
  }
}

function fileKey(f) {
  return `${f.name}-${f.size}-${f.lastModified}`;
}

export default function AddItem() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [photos, setPhotos] = useState([]);

  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [conditionText, setConditionText] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [locationText, setLocationText] = useState("");
  const [depositAmount, setDepositAmount] = useState(0);
  const [depositText, setDepositText] = useState(""); // untuk tampilan input yang sudah diformat
  const [point, setPoint] = useState(null); // {lat,lng}
  const [loadingCats, setLoadingCats] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  function formatIDRNumber(n) {
    return new Intl.NumberFormat("id-ID").format(n);
  }

  function onChangeDeposit(e) {
    // ambil angka saja
    const digits = e.target.value.replace(/[^\d]/g, "");
    const num = digits ? parseInt(digits, 10) : 0;

    setDepositAmount(num);
    setDepositText(digits ? formatIDRNumber(num) : "");
  }

  useEffect(() => {
    async function loadCategories() {
      setLoadingCats(true);
      const { data, error } = await supabase.from("categories").select("id,name").order("name");

      if (error) {
        setErrorMsg(error.message);
        setCategories([]);
      } else {
        setCategories(data ?? []);
      }
      setLoadingCats(false);
    }

    loadCategories();
  }, []);

  function onPickPhotos(e) {
    const newFiles = Array.from(e.target.files || []);

    setPhotos((prev) => {
      const map = new Map(prev.map((f) => [fileKey(f), f]));
      newFiles.forEach((f) => map.set(fileKey(f), f));
      const merged = Array.from(map.values());

      if (merged.length > 5) {
        setErrorMsg("Maksimal 5 foto. Hapus salah satu jika ingin menambah.");
        return merged.slice(0, 5);
      }

      setErrorMsg("");
      return merged;
    });

    e.target.value = "";
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!user) return setErrorMsg("User belum login.");
    if (!categoryId) return setErrorMsg("Pilih kategori.");
    if (!point) return setErrorMsg("Silakan klik peta untuk memilih lokasi barang.");
    if (photos.length > 5) return setErrorMsg("Maksimal 5 foto.");

    setSaving(true);
    try {
      const ewkt = `SRID=4326;POINT(${point.lng} ${point.lat})`;

      const { data: inserted, error } = await supabase
        .from("items")
        .insert({
          owner_id: user.id,
          title,
          description,
          condition_text: conditionText,
          category_id: Number(categoryId),
          location_text: locationText,
          location: ewkt,
          deposit_amount: Number(depositAmount),
        })
        .select("id")
        .single();

      if (error) throw error;

      const itemId = inserted.id;

      if (photos.length > 0) {
        await uploadPhotos({ userId: user.id, itemId, files: photos });
      }

      navigate("/items");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container>
      <div className="mb-4">
        <Link to="/items" className="text-sm font-medium text-brand-primary hover:underline">
          ← Kembali ke daftar
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Tambah Barang</h1>
        <p className="text-sm text-slate-700">Isi detail barang dan pilih lokasi di peta. Foto maksimal 5.</p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Nama barang</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Contoh: Bor listrik" />
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Kategori</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={loadingCats}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-primary/20 disabled:opacity-60"
            >
              <option value="">-- pilih --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Deskripsi</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Jelaskan kondisi, kelengkapan, dll." />
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">
              Kondisi / aturan pinjam <span className="text-slate-500">(opsional)</span>
            </label>
            <Input value={conditionText} onChange={(e) => setConditionText(e.target.value)} placeholder="Contoh: maksimal 3 hari, wajib dikembalikan bersih" />
          </div>

<div className="grid gap-1">
  <label className="text-sm font-semibold text-slate-800">
    Deposit
  </label>

  <div className="flex items-center gap-2">
    <span className="rounded-lg border border-slate-300 bg-brand-base px-3 py-2 text-sm font-bold text-brand-primary">
      Rp
    </span>

    <Input
      type="text"
      inputMode="numeric"
      value={depositText}
      onChange={onChangeDeposit}
      placeholder="0"
    />
  </div>

  <div className="text-xs text-slate-500">Isi 0 jika tidak ada deposit.</div>
</div>

          <div className="grid gap-2">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-800">Foto barang</div>
                <div className="text-xs text-slate-600">Maksimal 5 foto.</div>
              </div>
              <div className="text-xs text-slate-600">
                Dipilih: <b>{photos.length}</b>/5
              </div>
            </div>

            <input
              type="file"
              accept="image/*"
              multiple
              onChange={onPickPhotos}
              className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-accent file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-900 hover:file:brightness-95"
            />

            {photos.length > 0 ? (
              <div className="grid gap-2">
                {photos.map((f, idx) => (
                  <div key={fileKey(f)} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="text-sm text-slate-800">
                      {idx + 1}. {f.name}
                    </div>
                    <Button type="button" variant="outline" onClick={() => setPhotos((prev) => prev.filter((x) => x !== f))}>
                      Hapus
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">
              Keterangan lokasi <span className="text-slate-500">(opsional)</span>
            </label>
            <Input value={locationText} onChange={(e) => setLocationText(e.target.value)} placeholder="Contoh: Dekat pos satpam" />
          </div>

          <div className="grid gap-2">
            <div className="text-sm font-semibold text-slate-800">Lokasi barang (peta)</div>
            <div className="text-xs text-slate-600">
              Lokasi dipilih:{" "}
              {point ? (
                <span className="font-semibold">
                  {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
                </span>
              ) : (
                "(belum dipilih)"
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <MapPicker value={point} onChange={setPoint} />
            </div>
          </div>

          {errorMsg ? <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorMsg}</div> : null}

          <div className="flex items-center justify-end gap-2">
            <Link to="/items">
              <Button type="button" variant="outline">
                Batal
              </Button>
            </Link>
            <Button disabled={saving} type="submit">
              {saving ? "Menyimpan..." : "Simpan Barang"}
            </Button>
          </div>
        </form>
      </Card>
    </Container>
  );
}
