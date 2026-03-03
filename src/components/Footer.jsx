import { Link } from "react-router-dom";
import useIsAdmin from "../hooks/useIsAdmin";
import { useAuth } from "./AuthProvider";

function LogoMark() {
  return (
    <div className="grid grid-cols-2 gap-1">
      <div className="h-3 w-3 rounded bg-brand-accent" />
      <div className="h-3 w-3 rounded bg-brand-base/90" />
      <div className="h-3 w-3 rounded bg-brand-base/90" />
      <div className="h-3 w-3 rounded bg-brand-secondary" />
    </div>
  );
}

function SocialIcon({ label, href, children }) {
  return (
    <a
      href={href}
      aria-label={label}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-brand-base/20 text-brand-base/90 hover:bg-brand-base/10"
    >
      {children}
    </a>
  );
}

export default function Footer() {
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();

  return (
    <footer className="mt-12 bg-brand-primary">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4">
            <LogoMark />
          </div>

          {/* Links */}
          <div className="flex flex-wrap justify-center gap-6 text-sm font-semibold text-brand-base/90">
            <Link className="hover:text-brand-base hover:underline" to="/">
              Home
            </Link>
            <Link className="hover:text-brand-base hover:underline" to="/items">
              Items
            </Link>
            <Link className="hover:text-brand-base hover:underline" to="/search">
              Search
            </Link>

            {user ? (
              isAdmin ? (
                <Link className="hover:text-brand-base hover:underline" to="/admin">
                  Admin Panel
                </Link>
              ) : (
                <>
                  <Link className="hover:text-brand-base hover:underline" to="/my-items">
                    My Items
                  </Link>
                  <Link className="hover:text-brand-base hover:underline" to="/requests">
                    My Requests
                  </Link>
                </>
              )
            ) : (
              <>
                <Link className="hover:text-brand-base hover:underline" to="/login">
                  Login
                </Link>
                <Link className="hover:text-brand-base hover:underline" to="/register">
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Social */}
          <div className="mt-6 flex items-center gap-3">
            <SocialIcon label="Facebook" href="#">
              {/* simple F */}
              <span className="text-base font-extrabold">f</span>
            </SocialIcon>
            <SocialIcon label="Instagram" href="#">
              <span className="text-base font-extrabold">IG</span>
            </SocialIcon>
            <SocialIcon label="Pinterest" href="#">
              <span className="text-base font-extrabold">P</span>
            </SocialIcon>
          </div>

          <div className="mt-6 text-xs text-brand-base/80">
            © {new Date().getFullYear()} PinjemBang
          </div>
        </div>
      </div>
    </footer>
  );
}