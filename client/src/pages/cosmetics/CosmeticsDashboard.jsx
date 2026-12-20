import { useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';

function CosmeticsDashboard({ role = 'Manager' }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tenant, setTenant] = useState(null);

  // Fetch active tenant configuration
  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/tenant/public-config',
          {
            headers: {
              'x-tenant-subdomain': import.meta.env.VITE_TENANT_SUBDOMAIN,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || 'Failed to fetch tenant details.');
        }

        setTenant(result.tenant);
      } catch (err) {
        console.error('Tenant configuration error:', err.message);
      }
    };

    fetchTenant();
  }, []);

  // Fetch Cosmetics products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/workspace/items',
          {
            headers: {
              'x-tenant-subdomain': import.meta.env.VITE_TENANT_SUBDOMAIN,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || 'Failed to fetch products.');
        }

        setProducts(result.data || []);
      } catch (err) {
        setError(err.message || 'Unable to connect to the server.');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const companyName =
    tenant?.theme?.brandName || tenant?.name || 'ABC Cosmetics';

  const subdomain = tenant?.subdomain || '';
  const logoUrl = tenant?.theme?.logoUrl || '';

  const dashboardCards = [
    {
      title: 'Total Products',
      value: products.length,
      description: 'Products registered',
    },
    {
      title: 'Total Orders',
      value: '85',
      description: 'Sample orders',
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

      {/* Tenant Navbar */}
      <Navbar
        companyName={companyName}
        userName="Noor"
        role={role}
        subdomain={subdomain}
        logoUrl={logoUrl}
      />

      <div className="flex">

        {/* Tenant Sidebar */}
        <Sidebar
          role={role}
          companyName={companyName}
          subdomain={subdomain}
          logoUrl={logoUrl}
        />

        <main className="min-w-0 flex-1 p-6 md:p-8">

          <div>
            <h1 className="text-3xl font-bold text-[var(--color-navy)]">
              Cosmetics Dashboard
            </h1>

            <p className="mt-2 text-[var(--color-deep-blue)]">
              Welcome to your Cosmetics workspace.
            </p>
          </div>

          {/* Dashboard Summary Cards */}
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

          {/* Cosmetics Product List */}
          <section className="mt-10">
            <h2 className="mb-5 text-2xl font-bold text-[var(--color-navy)]">
              Cosmetics Products
            </h2>

            {loading && (
              <p className="text-[var(--color-deep-blue)]">
                Loading products...
              </p>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 p-4 text-red-600">
                {error}
              </p>
            )}

            {!loading && !error && products.length === 0 && (
              <p className="rounded-lg bg-white p-5 text-gray-500 shadow-sm">
                No products available yet.
              </p>
            )}

            {!loading && !error && products.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[var(--color-pale-blue)] bg-white shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-[var(--color-ice-white)]">
                    <tr>
                      <th className="p-4">Product ID</th>
                      <th className="p-4">Product Name</th>
                      <th className="p-4">Brand ID</th>
                      <th className="p-4">Category ID</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.map((product) => (
                      <tr
                        key={product._id}
                        className="border-t border-[var(--color-pale-blue)]"
                      >
                        <td className="p-4">{product.id}</td>
                        <td className="p-4 font-medium">
                          {product.name}
                        </td>
                        <td className="p-4">{product.brandId}</td>
                        <td className="p-4">{product.categoryId}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

        </main>
      </div>
    </div>
  );
}

export default CosmeticsDashboard;