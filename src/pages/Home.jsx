import { Link } from "react-router-dom";
import { useAuth } from "../components/AuthProvider";
import useIsAdmin from "../hooks/useIsAdmin";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

const HERO_IMAGE_URL = "/landing/pinjemBangBG.png"; // <-- ganti nama file sesuai milik Anda
const ABOUT_IMAGE_URL = "/landing/PinjemBangPersegi.png"; // <-- ganti nama file sesuai milik Anda

function FeatureCard({ title, desc }) {
  return (
    <div className="rounded-2xl bg-brand-primary/90 p-5 text-brand-base shadow-sm">
      <div className="text-sm font-extrabold tracking-wide">{title}</div>
      <p className="mt-2 text-sm text-brand-base/90">{desc}</p>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { isAdmin, loadingRole } = useIsAdmin();

  return (
    <div>
      {/* HERO */}
      <section className="relative -mt-24 min-h-[92vh] md:min-h-[100vh] overflow-hidden pt-32 pb-16 flex items-center">
        {/* Background image */}
        <div
          className="absolute inset-0 bg-center bg-cover"
          style={{
            backgroundImage: `url('${HERO_IMAGE_URL}')`,
          }}
        />

        {/* Overlay agar teks kebaca (gradient kiri) */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/10" />

        {/* Content */}
        <div className="relative w-full">
        <div className="mx-auto max-w-5xl px-4">
            <div className="max-w-3xl space-y-6">
              <h1 className="font-serif text-5xl md:text-7xl font-extrabold leading-[1.05] tracking-tight text-brand-base drop-shadow">
                Pinjam Barang,
                <br />
                Hemat & Berbagi
              </h1>

              <p className="max-w-xl text-base md:text-lg leading-relaxed text-brand-base/90">
                Platform peminjaman barang komunitas untuk mengurangi pembelian berlebih.
                Cari barang di sekitar Anda, ajukan peminjaman, lalu kembalikan dengan mudah.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link to="/search">
                  <button className="rounded-lg bg-brand-accent px-6 py-3 text-base font-extrabold text-brand-primary hover:brightness-95">
                    Cari Barang Terdekat
                  </button>
                </Link>

                <Link to="/items">
                  <button className="rounded-lg border border-brand-accent/80 bg-transparent px-6 py-3 text-base font-extrabold text-brand-base hover:bg-brand-accent/10">
                    Lihat Semua Barang
                  </button>
                </Link>

                {/* CTA dinamis */}
                {user ? (
                  loadingRole ? null : isAdmin ? (
                    <Link to="/admin">
                      <button className="rounded-lg bg-brand-accent px-6 py-3 text-base font-extrabold text-brand-primary hover:brightness-95">
                        Buka Admin Panel
                      </button>
                    </Link>
                  ) : (
                    <Link to="/items/new">
                        <button className="rounded-lg bg-brand-secondary px-5 py-2.5 text-sm font-extrabold text-brand-base hover:brightness-95">
                        Tambah Barang
                        </button>
                    </Link>
                  )
                ) : (
                  <Link to="/register">
                    <button className="rounded-lg bg-brand-secondary px-6 py-3 text-base font-extrabold text-brand-base hover:brightness-95">
                    Mulai (Register)
                    </button>
                  </Link>
                )}
              </div>

              <p className="text-xs text-brand-base/70">
                Tanpa pengiriman—proses peminjaman dilakukan offline sesuai kesepakatan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: SERVICES / FITUR */}
      <section className="bg-brand-base py-14">
        <Container>
          <div className="mb-6">
            <h2 className="mt-2 font-serif text-3xl font-extrabold text-brand-primary">
              Fitur Utama
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              Fokus pada peminjaman barang komunitas yang rapi, aman, dan mudah dipakai.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <FeatureCard
              title="Cari Berbasis Peta"
              desc="Temukan barang terdekat berdasarkan lokasi & radius."
            />
            <FeatureCard
              title="Jadwal & Anti Bentrok"
              desc="Pilih tanggal, cek ketersediaan, dan hindari jadwal bentrok."
            />
            <FeatureCard
              title="Chat Sederhana"
              desc="Koordinasi peminjaman dengan message log (tanpa realtime)."
            />
            <FeatureCard
              title="Review & Reputasi"
              desc="Bangun kepercayaan lewat rating setelah transaksi selesai."
            />
          </div>
        </Container>
      </section>

      {/* SECTION: ABOUT */}
      <section className="bg-brand-base pb-14">
        <Container>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
            <div>

              <h3 className="mt-3 font-serif text-3xl font-extrabold text-brand-primary">
                Berbagi Itu Menguntungkan
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                Banyak barang hanya dipakai sesekali—alat pertukangan, perlengkapan camping,
                stroller bayi, atau peralatan acara. Dengan berbagi, Anda bisa menghemat
                biaya dan mengurangi barang yang menumpuk.
              </p>

              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                PinjemBang membantu Anda menemukan barang di sekitar, mengatur jadwal, dan
                menyelesaikan transaksi pinjam-kembali dengan jelas.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/items">
                  <Button variant="secondary">Mulai Jelajah Barang</Button>
                </Link>
                <Link to="/search">
                  <Button variant="outline">Cari dengan Peta</Button>
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* Slot gambar air/penyiraman */}
              <div className="aspect-[4/3] w-full bg-slate-100">
                <img
                  src={ABOUT_IMAGE_URL}
                  alt="About"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    // kalau gambar belum ada, tampilkan background polos
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>

              <div className="p-4">
                <div className="text-sm font-extrabold text-slate-900">
                  Komunitas lebih kuat
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  Saling meminjam membangun kedekatan dan rasa percaya antar anggota komunitas.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* CTA / Newsletter style */}
      <section className="bg-brand-base pb-16">
        <Container>
            <Card className="bg-brand-secondary p-6 text-center text-brand-base border-brand-secondary/20">
            <h4 className="font-serif text-3xl font-extrabold text-brand-base">Mulai Berbagi Hari Ini</h4>
            <p className="mt-2 text-sm text-brand-base/90">
              Tambahkan barang yang jarang Anda pakai, atau cari barang yang Anda butuhkan.
            </p>

            <div className="mx-auto mt-5 flex max-w-xl flex-col gap-3 sm:flex-row">
              <input
                placeholder="Masukkan email (opsional)"
                className="w-full rounded-full border border-brand-base/30 bg-brand-base px-4 py-3 text-sm text-slate-900 outline-none"
              />
              <button className="rounded-full bg-brand-accent px-6 py-3 text-sm font-extrabold text-brand-primary hover:brightness-95">
                Subscribe
              </button>
            </div>

            <div className="mt-4 text-xs text-brand-base/80">
              (Demo) Form ini belum terhubung ke sistem newsletter.
            </div>
          </Card>
        </Container>
      </section>
    </div>
  );
}