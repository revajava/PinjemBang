import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Link, useNavigate } from "react-router-dom";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

export default function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'error'|'success', text: string }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setNotice(null);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (error) throw error;

      if (data.session) {
        navigate("/dashboard");
      } else {
        setNotice({
          type: "success",
          text: "Registrasi berhasil. Silakan cek email untuk verifikasi lalu login.",
        });
      }
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container className="max-w-md py-10">
      <Card className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Register</h1>
          <p className="mt-1 text-sm text-slate-600">
            Buat akun untuk mulai berbagi dan meminjam barang.
          </p>
        </div>

        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Nama Lengkap</label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Budi"
              autoComplete="name"
              required
            />
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Email</label>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="budi@mail.com"
              type="email"
              autoComplete="email"
              required
            />
          </div>

          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Password</label>
            <Input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
            />
            <div className="text-xs text-slate-500">Minimal 6 karakter.</div>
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

          <Button disabled={loading} type="submit" className="w-full">
            {loading ? "Memproses..." : "Daftar"}
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-sm">
          <p className="text-slate-700">
            Sudah punya akun?{" "}
            <Link to="/login" className="font-semibold text-brand-primary hover:underline">
              Login
            </Link>
          </p>
          <p>
            <Link to="/" className="font-semibold text-brand-primary hover:underline">
              Kembali ke Home
            </Link>
          </p>
        </div>
      </Card>
    </Container>
  );
}