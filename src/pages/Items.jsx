import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Link } from "react-router-dom";
import { getItemPhotoPublicUrl } from "../lib/storage";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function Items() {
  const [items, setItems] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setErrorMsg("");

        const { data, error } = await supabase.rpc("items_feed", {
        p_limit: 50,
        p_offset: 0,
        });

      if (error) {
        setErrorMsg(error.message);
        setItems([]);
      } else {
        setItems(data ?? []);
      }

      setLoading(false);
    }

    load();
  }, []);

  return (
    <Container>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar Barang</h1>
          <p className="mt-1 text-sm text-slate-700">Temukan barang di komunitas.</p>
        </div>

        <div className="flex gap-2">
          <Link to="/search">
            <Button variant="outline">Search</Button>
          </Link>
          <Link to="/items/new">
            <Button>+ Tambah Barang</Button>
          </Link>
        </div>
      </div>

      {loading ? <p className="text-sm text-slate-700">Loading...</p> : null}
      {errorMsg ? (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Error: {errorMsg}
        </div>
      ) : null}

      <div className="grid gap-3">
        {items.map((it) => {
          const sortedPhotos = [...(it.item_photos ?? [])].sort(
            (a, b) => a.position - b.position
          );
          const firstPhoto = sortedPhotos[0];
          const thumbUrl = firstPhoto ? getItemPhotoPublicUrl(firstPhoto.path) : null;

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
                    <div className="text-base font-semibold text-slate-900 line-clamp-1">
                    <Link to={`/items/${it.id}`} className="hover:underline">
                        {it.title}
                    </Link>
                    </div>
                  <div className="text-sm text-slate-600">
                    {it.categories?.name ?? "-"}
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

        {!loading && items.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-700">Belum ada item.</p>
          </Card>
        ) : null}
      </div>
    </Container>
  );
}