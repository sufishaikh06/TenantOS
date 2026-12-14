import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';

function CosmeticsDashboard({ role = 'Manager' }) {
  const dashboardCards = [
    {
      title: 'Total Products',
      value: '120',
      description: 'Products registered',
    },
    {
      title: 'Total Orders',
      value: '85',
      description: 'Orders received',
    },
    {
      title: 'Sales Revenue',
      value: '₹45,000',
      description: 'Sample revenue',
    },
    {
  title: 'Low Stock Products',
  value: '12',
  description: 'Products need restocking',
    },
    {
  title: 'Near-Expiry Products',
  value: '8',
  description: 'Products approaching expiry',
    },

  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Navbar
        companyName="ABC Cosmetics"
        userName="Noor"
        role={role}
      />

      <div className="flex">
        <Sidebar role={role} />

        <main className="min-w-0 flex-1 p-6 md:p-8">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-navy)]">
              Cosmetics Dashboard
            </h1>

            <p className="mt-2 text-[var(--color-deep-blue)]">
              Welcome to your Cosmetics workspace.
            </p>
          </div>

          <section className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {dashboardCards.map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm"
              >
                <h2 className="font-semibold text-[var(--color-deep-blue)]">
                  {card.title}
                </h2>

                <p className="mt-4 text-3xl font-bold text-[var(--color-navy)]">
                  {card.value}
                </p>

                <p className="mt-2 text-sm text-[var(--color-mid-blue)]">
                  {card.description}
                </p>
              </div>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}

export default CosmeticsDashboard;