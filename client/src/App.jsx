import React from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import LandingPage from "./pages/public/LandingPage.jsx";
import DomainSelectionPage from "./pages/public/DomainSelectionPage.jsx";
import SignupPage from "./pages/public/SignupPage.jsx";
import LoginPage from "./pages/login/LoginPage.jsx";
import BrandingSettingsPage from "./pages/settings/BrandingSettingsPage.jsx";
import EducationDashboard from "./pages/education/EducationDashboard";
import CosmeticsDashboard from "./pages/cosmetics/CosmeticsDashboard";
import FoodDashboard from "./pages/food/FoodDashboard.jsx";
import AuthCallback from "./pages/auth/AuthCallback.jsx";
import BrandLogo from "./components/BrandLogo.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx";
import { getAuthToken, getStoredBusinessDomain, getBaseAppOrigin, getHostSubdomain, logoutTenantSession } from "./api.js";

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error("[App] Render error:", error.message); }
  render() {
    if (this.state.error) return <main className="min-h-screen grid place-items-center p-6"><section className="rounded-2xl bg-white p-8 text-center shadow-xl"><h1 className="text-2xl font-bold">Workspace error</h1><p className="mt-3 text-gray-600">{this.state.error.message}</p><button type="button" className="mt-6 rounded-xl bg-[var(--brand-primary)] px-5 py-3 font-bold text-white" onClick={() => window.location.reload()}>Reload Workspace</button></section></main>;
    return this.props.children;
  }
}

function ProtectedRoute({ children, domain, admin = false }) {
  const location = useLocation();
  const { tenant, role, permissions } = useTheme();
  if (!getAuthToken()) return <Navigate to={`/login/${domain || getStoredBusinessDomain() || "education"}`} replace state={{ from: location.pathname }} />;
  const actualDomain = String(tenant?.domain || getStoredBusinessDomain() || "").toLowerCase();
  if (domain && actualDomain !== domain.toLowerCase()) return <Navigate to={`/dashboard/${actualDomain || "education"}`} replace />;
  if (admin && !["admin", "owner", "superadmin"].includes(String(role || "").toLowerCase()) && !permissions.some((item) => item.subject === "branding" && (item.action === "update" || item.action === "manage" || item.action === "*"))) return <main className="min-h-screen grid place-items-center p-6"><section className="rounded-2xl bg-white p-8 text-center shadow-xl"><h1 className="text-2xl font-bold">403 Access Denied</h1><p className="mt-3 text-gray-600">Only workspace administrators can change branding.</p><Link className="mt-6 inline-block rounded-xl bg-[var(--brand-primary)] px-5 py-3 font-bold text-white" to={`/dashboard/${actualDomain || "education"}`}>Back to Dashboard</Link></section></main>;
  return <ErrorBoundary>{children}</ErrorBoundary>;
}

function AppContent() {
  const { pathname } = useLocation();
  const { brand, tenant } = useTheme();
  const hideHeader = pathname === "/" || pathname === "/select-domain" || pathname === "/signup" || pathname.startsWith("/login/");
  const dashboardPath = `/dashboard/${String(tenant?.domain || getStoredBusinessDomain() || "education").toLowerCase()}`;
  return <div className="min-h-screen">
      {!hideHeader && <header className="tenant-app-header border-b border-[#D0E1F2] bg-white/95 px-4 py-3 shadow-sm"><nav className="mx-auto flex max-w-7xl items-center justify-between gap-4"><a href={getAuthToken() ? dashboardPath : (getHostSubdomain() ? `${getBaseAppOrigin()}/` : "/")} className="flex items-center gap-2 text-xl font-extrabold text-[var(--brand-primary)]"><BrandLogo alt="" className="h-9 w-9"/><span>{brand.brandName || "TenantOS"}</span></a><div className="flex items-center gap-3"><ThemeToggle />{getAuthToken() && <button type="button" className="rounded-full border px-4 py-2 text-sm font-bold" onClick={() => logoutTenantSession("/select-domain")}>Log out</button>}</div></nav></header>}
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/select-domain" element={<DomainSelectionPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/login" element={<Navigate to="/select-domain" replace />} />
      <Route path="/login/:domain" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/dashboard" element={<Navigate to={getAuthToken() ? dashboardPath : "/select-domain"} replace />} />
      <Route path="/dashboard/education" element={<ProtectedRoute domain="education"><EducationDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/food" element={<ProtectedRoute domain="food"><FoodDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/cosmetics" element={<ProtectedRoute domain="cosmetics"><CosmeticsDashboard /></ProtectedRoute>} />
      <Route path="/settings/branding" element={<ProtectedRoute admin><BrandingSettingsPage /></ProtectedRoute>} />
      <Route path="/dashboard/:domain/settings/branding" element={<Navigate to="/settings/branding" replace />} />
      <Route path="*" element={<main className="min-h-screen grid place-items-center p-6"><section className="text-center"><h1 className="text-4xl font-extrabold">404 Page Not Found</h1><div className="mt-5 flex justify-center gap-3"><Link className="rounded-xl bg-[var(--brand-primary)] px-4 py-2 font-bold text-white" to={dashboardPath}>Back to Dashboard</Link><Link className="rounded-xl border px-4 py-2 font-bold" to="/">Go Home</Link></div></section></main>} />
    </Routes>
  </div>;
}

export default function App() { return <BrowserRouter><ThemeProvider><AppContent /></ThemeProvider></BrowserRouter>; }
