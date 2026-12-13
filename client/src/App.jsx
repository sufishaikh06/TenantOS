import CosmeticsDashboardPage from './pages/cosmetics/CosmeticsDashboard';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

const routes = [
  { path: '/', label: 'Home' },
  { path: '/login', label: 'Login' },
  { path: '/select-domain', label: 'Select domain' },
  { path: '/dashboard/food', label: 'Food dashboard' },
  { path: '/dashboard/education', label: 'Education dashboard' },
];

function PlaceholderPage({ label }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center px-6 py-16">
      <section className="w-full rounded-2xl border border-[var(--color-soft-blue)] bg-white p-10 text-center shadow-sm">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-mid-blue)]">
          TenantOS foundation
        </p>
        <h1 className="text-4xl font-bold text-[var(--color-navy)]">
          {label}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[var(--color-deep-blue)]">
          This route is ready for the next phase of the TenantOS workspace.
        </p>
      </section>
    </main>
  );
}

function CosmeticsDashboard() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Navbar
        companyName="ABC Cosmetics"
        userName="Noor"
        role="manager"
      />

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
            {[
              'Total Products',
              'Total Orders',
              'Sales Revenue',
            ].map((title) => (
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
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--color-navy)]">
        <Routes>
          <Route
  path="/dashboard/cosmetics"
  element={<CosmeticsDashboardPage role="Manager" />}
/>

          {routes.map((route) => (
            <Route
              element={
                <>
                  <header className="border-b border-[var(--color-pale-blue)] bg-white">
                    <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-6 py-4">
                      <Link
                        className="mr-auto text-xl font-bold"
                        to="/"
                      >
                        TenantOS
                      </Link>

                      <Link to="/login">Login</Link>
                      <Link to="/select-domain">Select domain</Link>
                      <Link to="/dashboard/food">Food dashboard</Link>
                      <Link to="/dashboard/cosmetics">Cosmetics dashboard</Link>
                      <Link to="/dashboard/education">Education dashboard</Link>
                    </nav>
                  </header>

                  <PlaceholderPage label={route.label} />
                </>
              }
              key={route.path}
              path={route.path}
            />
          ))}
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
