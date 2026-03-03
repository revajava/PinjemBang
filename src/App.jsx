import { Routes, Route } from "react-router-dom";
import AppLayout from "./pages/AppLayout";
import { lazy, Suspense } from "react";
import Home from "./pages/Home";
import Items from "./pages/Items";
import ItemDetail from "./pages/ItemDetail";
import SearchItems from "./pages/SearchItems";
import AddItem from "./pages/AddItem";
import MyItems from "./pages/MyItems";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import RequireLocation from "./components/RequireLocation";
import AdminDashboard from "./pages/AdminDashboard";
import MyRequests from "./pages/MyRequests";
import OwnerRequests from "./pages/OwnerRequests";
import CompleteProfile from "./pages/CompleteProfile";
import CreateReview from "./pages/CreateReview";
import ReportItem from "./pages/ReportItem";
import AdminPanel from "./pages/AdminPanel";
import RequireAdmin from "./components/RequireAdmin";
import PublicOnly from "./components/PublicOnly";
import DashboardGate from "./components/DashboardGate";
import AdminReports from "./pages/AdminReports";
import RequestChat from "./pages/RequestChat";
import PublicProfile from "./pages/PublicProfile";

function NotFound() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">404</h1>
      <p className="mt-2 text-sm text-slate-700">Halaman tidak ditemukan.</p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Semua halaman dibungkus AppLayout -> Navbar + Footer muncul di semua halaman */}
      <Route element={<AppLayout />}>
        {/* Home */}
        <Route
          index
          element={
            <PublicOnly>
              <Home />
            </PublicOnly>
          }
        />

        {/* Auth */}
        <Route
          path="login"
          element={
            <PublicOnly>
              <Login />
            </PublicOnly>
          }
        />

        <Route
          path="register"
          element={
            <PublicOnly>
              <Register />
            </PublicOnly>
          }
        />

        {/* Profile */}
        <Route
          path="complete-profile"
          element={
            <ProtectedRoute>
              <CompleteProfile />
            </ProtectedRoute>
          }
        />

        {/* Dashboard */}
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <DashboardGate />
            </ProtectedRoute>
          }
        />

        {/* Items */}
        <Route path="items" element={<Items />} />
        <Route path="items/:id" element={<ItemDetail />} />
        <Route
          path="items/new"
          element={
            <ProtectedRoute>
              <RequireLocation>
                <AddItem />
              </RequireLocation>
            </ProtectedRoute>
          }
        />

        {/* Search */}
        <Route path="search" element={<SearchItems />} />

        {/* My Items */}
        <Route
          path="my-items"
          element={
            <ProtectedRoute>
              <MyItems />
            </ProtectedRoute>
          }
        />

        {/* Requests */}
        <Route
          path="requests"
          element={
            <ProtectedRoute>
              <MyRequests />
            </ProtectedRoute>
          }
        />

        <Route
          path="owner/requests"
          element={
            <ProtectedRoute>
              <OwnerRequests />
            </ProtectedRoute>
          }
        />

        {/* Chat */}
        <Route
          path="requests/:requestId/chat"
          element={
            <ProtectedRoute>
              <RequestChat />
            </ProtectedRoute>
          }
        />

        {/* Reviews */}
        <Route
          path="reviews/new/:requestId"
          element={
            <ProtectedRoute>
              <CreateReview />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin"
          element={
            <ProtectedRoute>
              <RequireAdmin>
                <AdminDashboard />
              </RequireAdmin>
            </ProtectedRoute>
          }
        />

        <Route
          path="admin/panel"
          element={
            <ProtectedRoute>
              <RequireAdmin>
                <AdminPanel />
              </RequireAdmin>
            </ProtectedRoute>
          }
        />

        <Route
          path="admin/reports"
          element={
            <ProtectedRoute>
              <RequireAdmin>
                <AdminReports />
              </RequireAdmin>
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="report/item/:id"
        element={
          <ProtectedRoute>
            <ReportItem />
          </ProtectedRoute>
        }
      />

      <Route path="u/:handle" element={<PublicProfile />} />
    </Routes>
  );
}
