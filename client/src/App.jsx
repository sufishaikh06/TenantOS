import React from "react";
import {
  BrowserRouter, Link, Navigate, Route, Routes, useLocation,
} from "react-router-dom";
import LandingPage from "./pages/public/LandingPage.jsx";
import DomainSelectionPage from "./pages/public/DomainSelectionPage.jsx";
import SignupPage from "./pages/public/SignupPage.jsx";
import LoginPage from "./pages/login/LoginPage.jsx";
import BrandingSettingsPage from "./pages/settings/BrandingSettingsPage.jsx";
import { getStoredBusinessDomain, getStoredUser } from "./api.js";
import EducationDashboard from "./pages/education/EducationDashboard";
import CosmeticsDashboard from "./pages/cosmetics/CosmeticsDashboard";
import { ThemeProvider } from "./context/ThemeContext.jsx";

function PlaceholderPage({ label }) {
  const { state } = useLocation();
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-xl w-full">
        <h1 className="text-3xl font-bold">{label}</h1>
        {state?.domainName && <p className="mt-3 text-blue-700">Workspace: {state.domainName}</p>}
        <p className="mt-4 text-gray-600">This dashboard is under development.</p>
        <Link to="/select-domain" className="inline-block mt-6 bg-blue-700 text-white px-6 py-3 rounded-full">
          Change Domain
        </Link>
      </section>
    </main>
  );
}

function AppContent() {
  const { pathname } = useLocation();
  const storedUser = getStoredUser();
  const hideHeader = pathname === "/" || pathname === "/select-domain" || pathname === "/signup" || pathname.startsWith("/login/");
  return (
    <div className="min-h-screen">
      {!hideHeader && (
        <header className="bg-white border-b px-6 py-4">
          <nav className="max-w-7xl mx-auto flex justify-between items-center">
            <Link to="/" className="text-2xl font-bold">TenantOS</Link>
            <div className="flex items-center gap-4">
              {pathname.startsWith("/dashboard/") && (
                <Link
                  to={`/dashboard/${(pathname.match(/^\/dashboard\/(food|cosmetics|education)/i)?.[1] || getStoredBusinessDomain() || "cosmetics").toLowerCase()}/settings/branding`}
                  className="text-sm font-semibold text-[#355982] hover:text-[#223A5E]"
                >
                  Branding Settings
                </Link>
              )}
              <Link to="/select-domain">Change Domain</Link>
            </div>
          </nav>
        </header>
      )}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/select-domain" element={<DomainSelectionPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<Navigate to="/select-domain" replace />} />
        <Route path="/login/:domain" element={<LoginPage />} />
        <Route path="/dashboard/food" element={<PlaceholderPage label="Food Dashboard" />} />
        <Route
  path="/dashboard/cosmetics/*"
  element={<CosmeticsDashboard role={storedUser?.role || "Manager"} />}
/>
        <Route path="/dashboard/education" element={<EducationDashboard />} />
        <Route path="/dashboard/:domain/settings/branding" element={<BrandingSettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><ThemeProvider><AppContent /></ThemeProvider></BrowserRouter>;
}
