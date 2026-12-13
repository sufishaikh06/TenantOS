import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import CosmeticsDashboardPage from "./pages/cosmetics/CosmeticsDashboard";
import DomainSelectionPage from "./pages/public/DomainSelectionPage.jsx";
import LandingPage from "./pages/public/LandingPage.jsx";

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
    <main className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center px-6 py-16">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <h1 className="text-4xl font-bold text-slate-900">{label}</h1>
        {selectedDomain && (
          <p className="mt-3 text-sm text-blue-700">
            Selected workspace: {selectedDomain}
          </p>
        )}
        <p className="mt-4 text-slate-600">
          This route is ready for the next phase of the TenantOS workspace.
        </p>
        <Link
          to="/select-domain"
          className="mt-6 inline-flex rounded-full bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800"
        >
          Change domain
        </Link>
      </section>
    </main>
  );
}

function CosmeticsDashboard() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Navbar companyName="ABC Cosmetics" userName="Noor" role="manager" />

      <div className="flex">
        <Sidebar role="Manager" />
        <main className="flex-1 p-8">
          <h1 className="text-3xl font-bold text-[var(--color-navy)]">
            Cosmetics Dashboard
          </h1>

          <p className="mt-2 text-[var(--color-deep-blue)]">
            Welcome to your Cosmetics workspace.
          </p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {["Total Products", "Total Orders", "Sales Revenue"].map(
              (title) => (
                <div
                  key={title}
                  className="rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm"
                >
                  <h2 className="font-semibold text-[var(--color-deep-blue)]">
                    {title}
                  </h2>
                  <p className="mt-3 text-2xl font-bold text-[var(--color-navy)]">
                    --
                  </p>
                </div>
              ),
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const isLandingPage = location.pathname === "/";
  const isDomainSelectionPage = location.pathname === "/select-domain";
  const isCosmeticsDashboard =
    location.pathname === "/dashboard/cosmetics";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--color-navy)]">
      {!isLandingPage &&
        !isDomainSelectionPage &&
        !isCosmeticsDashboard && (
          <header className="border-b border-slate-200 bg-white">
            <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-6 py-4">
              <Link className="mr-auto text-xl font-bold" to="/">
                TenantOS
              </Link>

              {appRoutes.map((route) => (
                <Link
                  className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100"
                  key={route.path}
                  to={route.path}
                >
                  {route.label}
                </Link>
              ))}
            </nav>
          </header>
        )}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/select-domain" element={<DomainSelectionPage />} />

        {appRoutes.map((route) => (
          <Route
          key={route.path}
          path={route.path}
          element={
            route.path === "/dashboard/cosmetics" ? (
              <CosmeticsDashboardPage role="Manager" />
            ) : (
              <PlaceholderPage label={route.label} />
            )
          }
        />
      ))}

        <Route path="*" element={<PlaceholderPage label="Page not found" />} />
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
