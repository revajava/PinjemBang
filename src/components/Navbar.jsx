import { Link, NavLink, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "./AuthProvider";
import useIsAdmin from "../hooks/useIsAdmin";

function LogoMark() {
  // logo kotak 2x2 sederhana seperti contoh
  return (
    <div className="grid grid-cols-2 gap-1">
      <div className="h-3 w-3 rounded bg-brand-accent" />
      <div className="h-3 w-3 rounded bg-brand-base/90" />
      <div className="h-3 w-3 rounded bg-brand-base/90" />
      <div className="h-3 w-3 rounded bg-brand-secondary" />
    </div>
  );
}

function NavItem({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          "rounded-lg px-3 py-2 text-sm font-semibold transition",
          isActive
            ? "bg-brand-base/15 text-brand-base"
            : "text-brand-base/90 hover:bg-brand-base/10 hover:text-brand-base",
        ].join(" ")
      }
    >
      {children}
    </NavLink>
  );
}

function CTAButton({ children, onClick, to }) {
  const cls =
    "rounded-lg bg-brand-accent px-4 py-2 text-sm font-extrabold text-brand-primary hover:brightness-95 transition";

  if (to) {
    return (
      <Link className={cls} to={to}>
        {children}
      </Link>
    );
  }

  return (
    <button className={cls} onClick={onClick} type="button">
      {children}
    </button>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();

  async function logout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  return (
        <header className="sticky top-0 z-[2000]">      {/* area luar (transparan) */}
      <div className="mx-auto max-w-5xl px-4 pt-4">
        {/* pill bar */}
        <div className="flex items-center justify-between rounded-2xl bg-brand-primary/90 px-4 py-3 shadow-lg backdrop-blur">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3">
            <LogoMark />
            <div className="text-lg font-extrabold tracking-wide text-brand-base">
              PinjemBang
            </div>
          </Link>

          {/* Menu */}
          <nav className="hidden items-center gap-1 md:flex">
            <NavItem to="/">Home</NavItem>
            <NavItem to="/items">Items</NavItem>
            <NavItem to="/search">Search</NavItem>

            {user ? (
              isAdmin ? (
                <NavItem to="/admin">Admin</NavItem>
              ) : (
                <>
                  <NavItem to="/my-items">My Items</NavItem>
                  <NavItem to="/requests">Requests</NavItem>
                  <NavItem to="/owner/requests">Owner</NavItem>
                </>
              )
            ) : null}
          </nav>

          {/* CTA kanan */}
          <div className="flex items-center gap-2">
            {!user ? (
              <CTAButton to="/login">Login</CTAButton>
            ) : isAdmin ? (
              <CTAButton to="/admin">Admin Panel</CTAButton>
            ) : (
              <CTAButton to="/items/new">Tambah Barang</CTAButton>
            )}

            {user ? (
              <button
                onClick={logout}
                className="hidden rounded-lg border border-brand-base/30 px-3 py-2 text-sm font-semibold text-brand-base/90 hover:bg-brand-base/10 md:inline-block"
              >
                Logout
              </button>
            ) : null}
          </div>
        </div>

        {/* menu mobile sederhana */}
        <div className="mt-2 flex flex-wrap gap-2 md:hidden">
          <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/items">
            Items
          </Link>
          <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/search">
            Search
          </Link>
          {user ? (
            isAdmin ? (
              <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/admin">
                Admin
              </Link>
            ) : (
              <>
                <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/my-items">
                  My Items
                </Link>
                <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/requests">
                  Requests
                </Link>
                <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/owner/requests">
                  Owner
                </Link>
              </>
            )
          ) : (
            <Link className="rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-brand-base" to="/register">
              Register
            </Link>
          )}
          {user ? (
            <button
              onClick={logout}
              className="rounded-lg border border-brand-primary px-3 py-2 text-sm font-semibold text-brand-primary"
            >
              Logout
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}