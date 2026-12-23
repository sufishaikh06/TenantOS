import { NavLink } from 'react-router-dom';

function Sidebar({
  role = 'Manager',
  companyName = 'Cosmetics Workspace',
  subdomain = '',
  logoUrl = '',
}) {
  const menuItems = [
    { label: 'Dashboard', path: '/dashboard/cosmetics', roles: ['Admin', 'Manager'] },
    { label: 'Products', path: '/dashboard/cosmetics/products', roles: ['Admin', 'Manager'] },
    { label: 'Inventory', path: '/dashboard/cosmetics/inventory', roles: ['Admin', 'Manager'] },
    { label: 'Orders', path: '/dashboard/cosmetics/orders', roles: ['Admin', 'Manager'] },
    { label: 'Customers', path: '/dashboard/cosmetics/customers', roles: ['Admin', 'Manager'] },
    { label: 'Reports', path: '/dashboard/cosmetics/reports', roles: ['Admin', 'Manager'] },
    { label: 'User Management', path: '/dashboard/cosmetics/users', roles: ['Admin'] },
    { label: 'Branding Settings', path: '/dashboard/cosmetics/settings/branding', roles: ['Admin'] },
  ];

  const visibleItems = menuItems.filter((item) =>
    item.roles.includes(role)
  );

  return (
    <aside className="min-h-screen w-64 shrink-0 border-r border-[var(--color-pale-blue)] bg-white p-5">

      {/* Tenant Branding */}
      <div className="mb-6 border-b border-[var(--color-pale-blue)] pb-5">

        {logoUrl && (
          <img
            src={logoUrl}
            alt={`${companyName} logo`}
            className="mb-3 h-12 w-12 rounded-lg object-contain"
          />
        )}

        <h2 className="text-lg font-bold text-[var(--color-navy)]">
          {companyName}
        </h2>

        {subdomain && (
          <span className="mt-2 inline-block rounded-full bg-[var(--color-pale-blue)] px-3 py-1 text-xs text-[var(--color-navy)]">
            {subdomain}
          </span>
        )}

        <p className="mt-2 text-xs font-semibold text-[var(--color-mid-blue)]">
          {role} Workspace
        </p>
      </div>

      {/* Navigation */}
      <nav className="space-y-2">
        {visibleItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `block rounded-lg px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-[var(--color-navy)] text-white'
                  : 'text-[var(--color-deep-blue)] hover:bg-[var(--color-ice-white)]'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;