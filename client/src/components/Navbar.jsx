function Navbar({
  companyName = 'ABC Cosmetics',
  userName = 'User',
  role = 'Manager',
  subdomain = '',
  logoUrl = '',
}) {
  return (
    <header className="flex items-center justify-between border-b border-[var(--color-pale-blue)] bg-white px-6 py-4 shadow-sm">

      {/* Tenant Branding */}
      <div className="flex items-center gap-3">

        {logoUrl && (
          <img
            src={logoUrl}
            alt={`${companyName} logo`}
            className="h-10 w-10 rounded-lg object-contain"
          />
        )}

        <div>
          <h1 className="text-xl font-bold text-[var(--color-navy)]">
            {companyName || 'TenantOS'}
          </h1>

          <p className="text-sm text-[var(--color-deep-blue)]">
            {companyName}
          </p>

          {subdomain && (
            <span className="mt-1 inline-block rounded-full bg-[var(--color-pale-blue)] px-3 py-1 text-xs font-medium text-[var(--color-navy)]">
              {subdomain}
            </span>
          )}
        </div>
      </div>

      {/* User Information */}
      <div className="flex items-center gap-3">

        <div className="text-right">
          <p className="text-sm font-semibold text-[var(--color-navy)]">
            {userName}
          </p>

          <span className="inline-block rounded-full bg-[var(--color-ice-white)] px-3 py-1 text-xs font-semibold text-[var(--color-deep-blue)]">
            {role}
          </span>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-pale-blue)] font-bold text-[var(--color-navy)]">
          {userName.charAt(0).toUpperCase()}
        </div>

      </div>
    </header>
  );
}

export default Navbar;
