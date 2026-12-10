import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';

const routes = [
  { path: '/', label: 'Home' },
  { path: '/login', label: 'Login' },
  { path: '/select-domain', label: 'Select domain' },
  { path: '/dashboard/food', label: 'Food dashboard' },
  { path: '/dashboard/cosmetics', label: 'Cosmetics dashboard' },
  { path: '/dashboard/education', label: 'Education dashboard' },
];

function PlaceholderPage({ label }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center px-6 py-16">
      <section className="w-full rounded-2xl border border-[var(--color-soft-blue)] bg-white p-10 text-center shadow-sm">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-mid-blue)]">
          TenantOS foundation
        </p>
        <h1 className="text-4xl font-bold text-[var(--color-navy)]">{label}</h1>
        <p className="mx-auto mt-4 max-w-xl text-[var(--color-deep-blue)]">
          This route is ready for the next phase of the TenantOS workspace.
        </p>
      </section>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--color-navy)]">
        <header className="border-b border-[var(--color-pale-blue)] bg-white">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-6 py-4">
            <Link className="mr-auto text-xl font-bold tracking-tight" to="/">
              TenantOS
            </Link>
            {routes.slice(1).map((route) => (
              <Link
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-deep-blue)] transition hover:bg-[var(--color-pale-blue)]"
                key={route.path}
                to={route.path}
              >
                {route.label}
              </Link>
            ))}
          </nav>
        </header>
        <Routes>
          {routes.map((route) => (
            <Route
              element={<PlaceholderPage label={route.label} />}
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
