
import React from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import BrandLogo from "./components/BrandLogo.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";

import LandingPage from "./pages/public/LandingPage.jsx";
import DomainSelectionPage from "./pages/public/DomainSelectionPage.jsx";
import SignupPage from "./pages/public/SignupPage.jsx";
import LoginPage from "./pages/login/LoginPage.jsx";

import BrandingSettingsPage from "./pages/settings/BrandingSettingsPage.jsx";
import RoleMatrixPage from "./pages/settings/RoleMatrixPage.jsx";
import UserManagementPage from "./pages/settings/UserManagementPage.jsx";

import EducationDashboard from "./pages/education/EducationDashboard";
import CosmeticsDashboard from "./pages/cosmetics/CosmeticsDashboard";
import FoodDashboard from "./pages/food/FoodDashboard.jsx";

import {
  getStoredBusinessDomain,
  getAuthToken,
  logoutTenantSession,
} from "./api.js";

import {
  PermissionProvider,
  usePermissions,
} from "./context/PermissionContext.jsx";

import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx";

function PlaceholderPage({ label }) {
  const { state } = useLocation();

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-xl w-full">
        <h1 className="text-3xl font-bold">{label}</h1>

        {state?.domainName && (
          <p className="mt-3 text-blue-700">
            Workspace: {state.domainName}
          </p>
        )}

        <p className="mt-4 text-gray-600">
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
  const { pathname } = useLocation();
  const { brand } = useTheme();
  const { hasPermission } = usePermissions();

  const hideHeader =
    pathname === "/" ||
    pathname === "/select-domain" ||
    pathname === "/signup" ||
    pathname.startsWith("/login/");

  const currentDomain =
    (
      pathname.match(/^\/dashboard\/(food|cosmetics|education)/i)?.[1] ||
      getStoredBusinessDomain() ||
      "cosmetics"
    ).toLowerCase();

  return (
    <div className="min-h-screen">
      {!hideHeader && (
        <header className="tenant-app-header border-b border-[#D0E1F2] bg-white/95 px-4 py-3 shadow-sm sm:px-6">
          <nav
            aria-label="Workspace navigation"
            className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-3"
          >
            <Link
              to="/"
              className="flex min-w-0 items-center gap-2 text-xl font-extrabold tracking-tight text-[#223A5E] sm:text-2xl"
            >
              <BrandLogo
                alt=""
                className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
              />
              <span>{brand.brandName || "TenantOS"}</span>
            </Link>

            <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4">
              {pathname.startsWith("/dashboard/") && getAuthToken() && (
                <Link
                  to={`/dashboard/${currentDomain}/settings/branding`}
                  className="rounded-full px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] hover:text-[#223A5E] focus:outline-none focus:ring-2 focus:ring-[#9FC0E3] sm:px-4 sm:text-sm"
                >
                  Branding Settings
                </Link>
              )}

              {pathname.startsWith("/dashboard/") &&
                hasPermission("roles", "read", "*") && (
                  <Link
                    to={`/dashboard/${currentDomain}/settings/roles`}
                    className="rounded-full px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] sm:px-4 sm:text-sm"
                  >
                    Roles
                  </Link>
                )}

              {pathname.startsWith("/dashboard/") &&
                hasPermission("users", "read", "*") && (
                  <Link
                    to={`/dashboard/${currentDomain}/settings/users`}
                    className="rounded-full px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] sm:px-4 sm:text-sm"
                  >
                    Users
                  </Link>
                )}

              {!getAuthToken() && (
                <Link
                  to="/select-domain"
                  className="rounded-full px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] sm:px-4 sm:text-sm"
                >
                  Change Domain
                </Link>
              )}

              <ThemeToggle />

              {getAuthToken() && (
                <button
                  type="button"
                  onClick={() => logoutTenantSession()}
                  className="rounded-full border border-[#D0E1F2] px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] sm:px-4 sm:text-sm"
                >
                  Log out
                </button>
              )}
            </div>
          </nav>
        </header>
      )}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/select-domain" element={<DomainSelectionPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route
          path="/login"
          element={<Navigate to="/select-domain" replace />}
        />
        <Route path="/login/:domain" element={<LoginPage />} />

        <Route path="/dashboard/food" element={<FoodDashboard />} />
        <Route path="/dashboard/cosmetics" element={<CosmeticsDashboard />} />
        <Route path="/dashboard/education" element={<EducationDashboard />} />

        <Route
          path="/settings/branding"
          element={<BrandingSettingsPage />}
        />
        <Route
          path="/dashboard/:domain/settings/branding"
          element={<BrandingSettingsPage />}
        />
        <Route
          path="/dashboard/:domain/settings/roles"
          element={<RoleMatrixPage />}
        />
        <Route
          path="/dashboard/:domain/settings/users"
          element={<UserManagementPage />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <PermissionProvider>
          <AppContent />
        </PermissionProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
