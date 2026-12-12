function Navbar({
  companyName = 'ABC Cosmetics',
  userName = 'User',
  role = 'Manager',
}) {
  return (
    <header className="flex items-center justify-between border-b border-[var(--color-pale-blue)] bg-white px-6 py-4 shadow-sm">
      
      {/* Brand and company */}
      <div>
        <h1 className="text-xl font-bold text-[var(--color-navy)]">
          TenantOS
        </h1>

        <p className="text-sm text-[var(--color-deep-blue)]">
          {companyName}
        </p>
      </div>

      {/* User information */}
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-semibold text-[var(--color-navy)]">
            {userName}
          </p>

          <p className="text-xs text-[var(--color-mid-blue)]">
            {role}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-pale-blue)] font-bold text-[var(--color-navy)]">
          {userName.charAt(0).toUpperCase()}
        </div>
      </div>

    </header>
  );
}

export default Navbar;