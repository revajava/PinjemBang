import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Link, useNavigate } from "react-router-dom";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'error'|'success', text: string }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setNotice(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;

      navigate("/dashboard");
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
          <h1 className="text-2xl font-bold text-slate-900">Login</h1>
          <p className="mt-1 text-sm text-slate-600">
            Masuk untuk meminjam atau mengelola barang.
          </p>
        </div>

        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-semibold text-slate-800">Email</label>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="nama@email.com"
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
              autoComplete="current-password"
              required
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

          <Button disabled={loading} type="submit" className="w-full">
            {loading ? "Memproses..." : "Login"}
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-sm">
          <p className="text-slate-700">
            Belum punya akun?{" "}
            <Link to="/register" className="font-semibold text-brand-primary hover:underline">
              Register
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