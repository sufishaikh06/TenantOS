
import React from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import CosmeticsDashboardPage from "./pages/cosmetics/CosmeticsDashboard";
import DomainSelectionPage from "./pages/public/DomainSelectionPage.jsx";
import LandingPage from "./pages/public/LandingPage.jsx";
import LoginPage from "./pages/login/LoginPage.jsx";

const appRoutes = [
  { path: "/login", label: "Login" },
  { path: "/dashboard/food", label: "Food dashboard" },
  { path: "/dashboard/cosmetics", label: "Cosmetics dashboard" },
  { path: "/dashboard/education", label: "Education dashboard" },
];

function PlaceholderPage({ label }) {
  const location = useLocation();
  const selectedDomain = location.state?.domainName;

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-xl w-full">
        <h1 className="text-3xl font-bold">{label}</h1>

        {selectedDomain && (
          <p className="mt-3 text-blue-700">
            Workspace: {selectedDomain}
          </p>
        )}

        <p className="mt-4 text-slate-600">
          This dashboard is under development.
        </p>

        <Link
          to="/select-domain"
          className="inline-block mt-6 bg-blue-700 text-white px-6 py-3 rounded-full"
        >
          Change Domain
        </Link>
      </section>
    </main>
  );
}

function AppContent() {
  const location = useLocation();

  const hideHeader =
    location.pathname === "/" ||
    location.pathname === "/select-domain" ||
    location.pathname.startsWith("/login/") ||
    location.pathname === "/dashboard/cosmetics";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--color-navy)]">
      {!hideHeader && (
        <header className="bg-white border-b px-6 py-4">
          <nav className="max-w-7xl mx-auto flex justify-between items-center">
            <Link to="/" className="text-2xl font-bold">
              TenantOS
            </Link>

            <Link to="/select-domain">
              Change Domain
            </Link>
          </nav>
        </header>
      )}

      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/select-domain"
          element={<DomainSelectionPage />}
        />

        <Route
          path="/login"
          element={<Navigate to="/select-domain" replace />}
        />

        <Route
          path="/login/:domain"
          element={<LoginPage />}
        />

        <Route
          path="/dashboard/food"
          element={<PlaceholderPage label="Food Dashboard" />}
        />

        <Route
          path="/dashboard/cosmetics"
          element={<CosmeticsDashboardPage role="Manager" />}
        />

        <Route
          path="/dashboard/education"
          element={<PlaceholderPage label="Education Dashboard" />}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
