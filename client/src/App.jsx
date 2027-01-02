
import React from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import LandingPage from "./pages/public/LandingPage.jsx";
import DomainSelectionPage from "./pages/public/DomainSelectionPage.jsx";
import SignupPage from "./pages/public/SignupPage.jsx";
import LoginPage from "./pages/login/LoginPage.jsx";
import AuthCallback from "./pages/auth/AuthCallback.jsx";

import BrandLogo from "./components/BrandLogo.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";

import BrandingSettingsPage from "./pages/settings/BrandingSettingsPage.jsx";
import RoleMatrixPage from "./pages/settings/RoleMatrixPage.jsx";
import UserManagementPage from "./pages/settings/UserManagementPage.jsx";
import BillingUsagePage from "./pages/settings/BillingUsagePage.jsx";

import EducationDashboard from "./pages/education/EducationDashboard";
import CosmeticsDashboard from "./pages/cosmetics/CosmeticsDashboard";
import FoodDashboard from "./pages/food/FoodDashboard.jsx";

import {
  getAuthToken,
  getStoredBusinessDomain,
  getBaseAppOrigin,
  getHostSubdomain,
  logoutTenantSession,
} from "./api.js";

import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx";
import {
  PermissionProvider,
  usePermissions,
} from "./context/PermissionContext.jsx";

class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("[App] Render error:", error.message);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="min-h-screen grid place-items-center p-6">
          <section className="rounded-2xl bg-white p-8 text-center shadow-xl">
            <h1 className="text-2xl font-bold">Workspace error</h1>
            <p className="mt-3 text-gray-600">
              {this.state.error.message}
            </p>
            <button
              type="button"
              className="mt-6 rounded-xl bg-[var(--brand-primary)] px-5 py-3 font-bold text-white"
              onClick={() => window.location.reload()}
            >
              Reload Workspace
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

function ProtectedRoute({ children, domain, admin = false }) {
  const location = useLocation();
  const { tenant, role, permissions = [] } = useTheme();

  if (!getAuthToken()) {
    return (
      <Navigate
        to={`/login/${domain || getStoredBusinessDomain() || "education"}`}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  const actualDomain = String(
    tenant?.domain || getStoredBusinessDomain() || ""
  ).toLowerCase();

  if (domain && actualDomain !== domain.toLowerCase()) {
    return (
      <Navigate
        to={`/dashboard/${actualDomain || "education"}`}
        replace
      />
    );
  }

  const canManageBranding = Array.isArray(permissions) &&
    permissions.some(
      (item) =>
        item.subject === "branding" &&
        ["update", "manage", "*"].includes(item.action)
    );

  if (
    admin &&
    !["admin", "owner", "superadmin"].includes(
      String(role || "").toLowerCase()
    ) &&
    !canManageBranding
  ) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <section className="rounded-2xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold">403 Access Denied</h1>
          <p className="mt-3 text-gray-600">
            Only workspace administrators can change branding.
          </p>
          <Link
            className="mt-6 inline-block rounded-xl bg-[var(--brand-primary)] px-5 py-3 font-bold text-white"
            to={`/dashboard/${actualDomain || "education"}`}
          >
            Back to Dashboard
          </Link>
        </section>
      </main>
    );
  }

  return <ErrorBoundary>{children}</ErrorBoundary>;
}

function PermissionRoute({ children, subject }) {
  const { hasPermission } = usePermissions();

  if (!hasPermission(subject, "read", "*")) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <section className="rounded-2xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold">403 Access Denied</h1>
          <p className="mt-3 text-gray-600">
            You do not have permission to access this page.
          </p>
          <Link
            className="mt-6 inline-block rounded-xl bg-[var(--brand-primary)] px-5 py-3 font-bold text-white"
            to={`/dashboard/${getStoredBusinessDomain() || "education"}`}
          >
            Back to Dashboard
          </Link>
        </section>
      </main>
    );
  }

  return <ErrorBoundary>{children}</ErrorBoundary>;
}

function AppContent() {
  const { pathname } = useLocation();
  const { brand, tenant } = useTheme();
  const { hasPermission } = usePermissions();

  const hideHeader =
    pathname === "/" ||
    pathname === "/select-domain" ||
    pathname === "/signup" ||
    pathname.startsWith("/login/") ||
    pathname === "/auth/callback";

  const currentDomain = (
    pathname.match(/^\/dashboard\/(food|cosmetics|education)/i)?.[1] ||
    tenant?.domain ||
    getStoredBusinessDomain() ||
    "education"
  ).toLowerCase();

  const dashboardPath = `/dashboard/${currentDomain}`;

  const logoHref = getAuthToken()
    ? dashboardPath
    : getHostSubdomain()
      ? `${getBaseAppOrigin()}/`
      : "/";

  return (
    <div className="min-h-screen">
      {!hideHeader && (
        <header className="tenant-app-header border-b border-[#D0E1F2] bg-white/95 px-4 py-3 shadow-sm sm:px-6">
          <nav
            aria-label="Workspace navigation"
            className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-3"
          >
            <a
              href={logoHref}
              className="flex min-w-0 items-center gap-2 text-xl font-extrabold tracking-tight text-[#223A5E] sm:text-2xl"
            >
              <BrandLogo
                alt=""
                className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
              />
              <span>{brand.brandName || "TenantOS"}</span>
            </a>

            <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4">
              {pathname.startsWith("/dashboard/") && getAuthToken() && (
                <Link
                  to={`/dashboard/${currentDomain}/settings/branding`}
                  className="rounded-full px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] hover:text-[#223A5E] sm:px-4 sm:text-sm"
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

              {pathname.startsWith("/dashboard/") &&
                hasPermission("billing", "read", "*") && (
                  <Link
                    to={`/dashboard/${currentDomain}/settings/billing`}
                    className="rounded-full px-3 py-2 text-xs font-bold text-[#355982] transition hover:bg-[#F3F8FD] sm:px-4 sm:text-sm"
                  >
                    Billing & Usage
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
                  onClick={() => logoutTenantSession("/select-domain")}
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
        <Route path="/auth/callback" element={<AuthCallback />} />

        <Route
          path="/dashboard"
          element={
            <Navigate
              to={getAuthToken() ? dashboardPath : "/select-domain"}
              replace
            />
          }
        />

        <Route
          path="/dashboard/education"
          element={
            <ProtectedRoute domain="education">
              <EducationDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/food"
          element={
            <ProtectedRoute domain="food">
              <FoodDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/cosmetics"
          element={
            <ProtectedRoute domain="cosmetics">
              <CosmeticsDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings/branding"
          element={
            <ProtectedRoute admin>
              <BrandingSettingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/:domain/settings/branding"
          element={
            <ProtectedRoute admin>
              <BrandingSettingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/:domain/settings/roles"
          element={
            <ProtectedRoute>
              <PermissionRoute subject="roles">
                <RoleMatrixPage />
              </PermissionRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/:domain/settings/users"
          element={
            <ProtectedRoute>
              <PermissionRoute subject="users">
                <UserManagementPage />
              </PermissionRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/:domain/settings/billing"
          element={
            <ProtectedRoute>
              <PermissionRoute subject="billing">
                <BillingUsagePage />
              </PermissionRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <main className="min-h-screen grid place-items-center p-6">
              <section className="text-center">
                <h1 className="text-4xl font-extrabold">
                  404 Page Not Found
                </h1>
                <div className="mt-5 flex justify-center gap-3">
                  <Link
                    className="rounded-xl bg-[var(--brand-primary)] px-4 py-2 font-bold text-white"
                    to={dashboardPath}
                  >
                    Back to Dashboard
                  </Link>
                  <Link
                    className="rounded-xl border px-4 py-2 font-bold"
                    to="/"
                  >
                    Go Home
                  </Link>
                </div>
              </section>
            </main>
          }
        />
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
