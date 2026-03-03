import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import MapPicker from "../components/MapPicker";
import { getItemPhotoPublicUrl } from "../lib/storage";
import { Link } from "react-router-dom";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

export default function SearchItems() {
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");

  const [center, setCenter] = useState(null); // {lat,lng}
  const [radiusKm, setRadiusKm] = useState(3);

  const [results, setResults] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function loadCategories() {
      setLoadingCats(true);
      const { data, error } = await supabase
        .from("categories")
        .select("id,name")
        .order("name");

      if (!error) setCategories(data ?? []);
      setLoadingCats(false);
    }

    loadCategories();
  }, []);

  async function onSearch() {
    setErrorMsg("");

    if (!center) {
      setErrorMsg("Silakan klik peta untuk menentukan lokasi pencarian.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.rpc("items_nearby", {
        p_lat: center.lat,
        p_lng: center.lng,
        p_radius_m: Math.round(radiusKm * 1000),
        p_category_id: categoryId ? Number(categoryId) : null,
      });

      if (error) throw error;
      setResults(data ?? []);
    } catch (e) {
      setErrorMsg(e.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container>
      <div className="mb-4">
        <Link to="/items" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali ke daftar barang
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Cari Barang (Terdekat)</h1>
        <p className="mt-1 text-sm text-slate-700">
          Klik peta untuk memilih titik pusat pencarian, lalu tentukan radius.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        {/* PETA */}
        <Card className="p-0">
          <div className="border-b border-slate-200 px-4 py-3">
            <div className="text-sm font-semibold text-slate-900">Pilih Titik</div>
            <div className="mt-1 text-xs text-slate-600">
              Titik:{" "}
              {center ? (
                <span className="font-semibold text-slate-900">
                  {center.lat.toFixed(6)}, {center.lng.toFixed(6)}
                </span>
              ) : (
                "(belum dipilih)"
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-b-xl">
            {/* MapPicker sudah punya height, kita hanya beri border/rounded dari wrapper */}
            <MapPicker value={center} onChange={setCenter} />
          </div>
        </Card>

        {/* FILTER */}
        <Card>
          <div className="mb-3">
            <div className="text-sm font-semibold text-slate-900">Filter</div>
            <div className="mt-1 text-xs text-slate-600">
              Semakin besar radius, hasil makin banyak.
            </div>
          </div>

          <div className="grid gap-4">
            <div className="grid gap-1">
              <label className="text-sm font-semibold text-slate-800">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={loadingCats}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-primary/20 disabled:opacity-60"
              >
                <option value="">Semua</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1">
              <label className="text-sm font-semibold text-slate-800">Radius (km)</label>
              <Input
                type="number"
                min={1}
                max={50}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
              />
            </div>

            {errorMsg ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {errorMsg}
              </div>
            ) : null}

            <Button type="button" onClick={onSearch} disabled={loading} className="w-full">
              {loading ? "Mencari..." : "Cari"}
            </Button>

            <div className="text-xs text-slate-500">
              Tips: Jika hasil kosong, coba radius lebih besar (mis. 10–20 km).
            </div>
          </div>
        </Card>
      </div>

      {/* HASIL */}
      <div className="mt-6">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-bold text-slate-900">Hasil</h2>
          <div className="text-sm text-slate-600">
            {results.length} item
          </div>
        </div>

        {loading ? <p className="text-sm text-slate-700">Loading...</p> : null}

        <div className="grid gap-3">
          {results.map((it) => {
            const thumbUrl = it.thumb_path ? getItemPhotoPublicUrl(it.thumb_path) : null;
            const km = (it.distance_m / 1000).toFixed(2);

            return (
              <Card key={it.id} className="p-0">
                <div className="grid grid-cols-[120px_1fr] gap-3 p-4">
                  <div className="h-[90px] w-[120px] overflow-hidden rounded-lg bg-slate-100">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={it.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                        No photo
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      <Link to={`/items/${it.id}`} className="hover:underline">
                        {it.title}
                      </Link>
                    </div>

                    <div className="text-sm text-slate-600">
                      {it.category_name ?? "-"}
                    </div>

                    <div className="mt-2 text-xs text-slate-500">
                      Jarak: <span className="font-semibold text-slate-900">{km} km</span>
                    </div>

                    <div className="mt-2 text-xs text-slate-500">
                    Rating pemilik:{" "}
                    <span className="font-semibold text-slate-900">
                        {it.owner_review_count > 0 ? `${it.owner_avg_rating}/5` : "-"}
                    </span>
                    {it.owner_review_count > 0 ? (
                        <span> ({it.owner_review_count} ulasan)</span>
                    ) : null}
                    </div>

                    {it.description ? (
                      <p className="mt-2 text-sm text-slate-700 line-clamp-2">
                        {it.description}
                      </p>
                    ) : null}

                    <p className="mt-2 text-xs text-slate-500">
                      Lokasi: {it.location_text ?? "-"}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}

          {!loading && results.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-700">
                Belum ada hasil. Klik peta lalu tekan <b>Cari</b>.
              </p>
            </Card>
          ) : null}
        </div>
      </div>
    </Container>
  );
}