import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import MapPicker from "../components/MapPicker";

export default function Profile({ onboarding = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [locationText, setLocationText] = useState("");
  const [point, setPoint] = useState(null); // {lat,lng}

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null); // {type,text}
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const [pwNotice, setPwNotice] = useState(null); // {type, text}
  const [username, setUsername] = useState("");
  const [usernameLocked, setUsernameLocked] = useState(false);

  useEffect(() => {
    async function load() {
      if (!user) return;

      setLoading(true);
      setNotice(null);

      const { data, error } = await supabase.rpc("my_profile");
      if (error) {
        setNotice({ type: "error", text: error.message });
        setLoading(false);
        return;
      }

      const p = data?.[0];
      setUsername(p?.username ?? "");
      setUsernameLocked(!!p?.username);
      setFullName(p?.full_name ?? "");
      setLocationText(p?.location_text ?? "");

      if (p?.lat != null && p?.lng != null) {
        setPoint({ lat: p.lat, lng: p.lng });
      } else {
        setPoint(null);
      }

      setLoading(false);
    }

    load();
  }, [user]);

  async function onSave(e) {
    e.preventDefault();
    setNotice(null);

    if (!fullName.trim()) {
      setNotice({ type: "error", text: "Nama wajib diisi." });
      return;
    }
    if (!point) {
      setNotice({ type: "error", text: "Silakan klik peta untuk memilih lokasi." });
      return;
    }

    setSaving(true);
    try {
      const ewkt = `SRID=4326;POINT(${point.lng} ${point.lat})`;

      const payload = {
        full_name: fullName.trim(),
        location_text: locationText,
        location: ewkt,
      };

      // username hanya dikirim kalau belum terkunci (belum pernah diset)
      if (!usernameLocked) payload.username = username.trim() || null;

      const { error } = await supabase.from("profiles").update(payload).eq("id", user.id);

      if (error) throw error;
      setNotice({ type: "success", text: "Profil berhasil disimpan." });

      // kalau onboarding, setelah save langsung ke dashboard
      if (onboarding) navigate("/dashboard");
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwNotice(null);

    if (!newPassword || newPassword.length < 6) {
      setPwNotice({ type: "error", text: "Password minimal 6 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwNotice({ type: "error", text: "Konfirmasi password tidak sama." });
      return;
    }

    setChangingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setPwNotice({ type: "success", text: "Password berhasil diubah." });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwNotice({ type: "error", text: err.message });
    } finally {
      setChangingPw(false);
    }
  }

  if (loading) {
    return (
      <Container className="max-w-3xl">
        <p className="text-sm text-slate-700">Loading...</p>
      </Container>
    );
  }

  return (
    <Container className="max-w-3xl">
      <div className="mb-4">
        <Link to="/dashboard" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-brand-primary">Profil</h1>
        <p className="mt-1 text-sm text-slate-700">{onboarding ? "Lengkapi profil dan lokasi agar fitur pencarian peta bisa digunakan." : "Ubah nama dan lokasi Anda."}</p>
      </div>

      <Card className="bg-white">
        <form onSubmit={onSave} className="grid gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-bold text-slate-800">Nama Lengkap</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-bold text-slate-800">Username (untuk link profil publik)</label>

            <input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))}
              disabled={usernameLocked}
              placeholder="contoh: revana"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-primary/20 disabled:bg-slate-100"
            />

            <div className="text-xs text-slate-500">Format: 3–20 karakter, huruf kecil/angka/titik/underscore. {usernameLocked ? "Username tidak bisa diubah setelah diset." : null}</div>
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-bold text-slate-800">
              Keterangan lokasi <span className="text-slate-500">(opsional)</span>
            </label>
            <Input value={locationText} onChange={(e) => setLocationText(e.target.value)} placeholder="Contoh: Dekat pos satpam / RT 02" />
          </div>

          <div className="grid gap-2">
            <div className="text-sm font-bold text-slate-800">Lokasi di peta</div>
            <div className="text-xs text-slate-600">
              Lokasi dipilih:{" "}
              {point ? (
                <span className="font-semibold text-slate-900">
                  {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
                </span>
              ) : (
                "(belum dipilih)"
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <MapPicker value={point} onChange={setPoint} />
            </div>
          </div>

          {notice ? <div className={`rounded-lg border px-3 py-2 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{notice.text}</div> : null}

          <Card className="mt-4 bg-white">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">Ganti Password</h2>
              <p className="mt-1 text-sm text-slate-700">Gunakan password minimal 6 karakter.</p>
            </div>

            <form onSubmit={changePassword} className="grid gap-4">
              <div className="grid gap-1">
                <label className="text-sm font-bold text-slate-800">Password baru</label>
                <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
              </div>

              <div className="grid gap-1">
                <label className="text-sm font-bold text-slate-800">Konfirmasi password baru</label>
                <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
              </div>

              {pwNotice ? <div className={`rounded-lg border px-3 py-2 text-sm ${pwNotice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{pwNotice.text}</div> : null}

              <div className="flex justify-end">
                <Button type="submit" disabled={changingPw}>
                  {changingPw ? "Mengubah..." : "Ubah Password"}
                </Button>
              </div>
            </form>
          </Card>

          <div className="flex justify-end gap-2">
            <Link to="/dashboard">
              <Button type="button" variant="outline">
                Batal
              </Button>
            </Link>
            <Button disabled={saving} type="submit">
              {saving ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Card>
    </Container>
  );
}
