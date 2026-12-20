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

  // Fetch live Cosmetics products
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

        setProducts(Array.isArray(result.data) ? result.data : []);
      } catch (err) {
        setError(err.message || 'Unable to connect to the server.');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Calculate live dashboard metrics
  const totalProducts = products.length;

  const totalBrands = new Set(
    products.map((product) => product.brandId).filter(Boolean)
  ).size;

  const totalCategories = new Set(
    products.map((product) => product.categoryId).filter(Boolean)
  ).size;

  const activeSKUs = products.reduce((total, product) => {
    const variants = Array.isArray(product.variants) ? product.variants : [];

    return (
      total +
      variants.filter((variant) => variant.isActive !== false && variant.sku).length
    );
  }, 0);

  // Prepare live SKU feed
  const skuFeed = products.flatMap((product) =>
    (Array.isArray(product.variants) ? product.variants : []).map((variant) => ({
      ...variant,
      productId: product.id,
      productName: product.name,
      brandId: product.brandId,
      categoryId: product.categoryId,
    }))
  );

  const companyName =
    tenant?.theme?.brandName || tenant?.name || 'ABC Cosmetics';

  const subdomain = tenant?.subdomain || '';
  const logoUrl = tenant?.theme?.logoUrl || '';

  const dashboardCards = [
    {
      title: 'Total Products',
      value: totalProducts,
      description: 'Products registered',
    },
    {
      title: 'Total Brands',
      value: totalBrands,
      description: 'Unique brands registered',
    },
    {
      title: 'Total Categories',
      value: totalCategories,
      description: 'Product categories',
    },
    {
      title: 'Active SKUs',
      value: activeSKUs,
      description: 'Active product variants',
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

          {/* Live Dashboard Summary Cards */}
          <section className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {dashboardCards.map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm"
              >
                <h2 className="font-semibold text-[var(--color-deep-blue)]">
                  {card.title}
                </h2>

                <p className="mt-4 text-3xl font-bold text-[var(--color-navy)]">
                  {loading ? '...' : card.value}
                </p>

                <p className="mt-2 text-sm text-[var(--color-mid-blue)]">
                  {card.description}
                </p>
              </div>
            ))}
          </section>

          {/* Live Cosmetics SKU Feed */}
          <section className="mt-10">
            <h2 className="mb-5 text-2xl font-bold text-[var(--color-navy)]">
              Cosmetics SKU Feed
            </h2>

            {loading && (
              <p className="text-[var(--color-deep-blue)]">
                Loading SKU records...
              </p>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 p-4 text-red-600">
                {error}
              </p>
            )}

            {!loading && !error && skuFeed.length === 0 && (
              <p className="rounded-lg bg-white p-5 text-gray-500 shadow-sm">
                No SKU variants available yet.
              </p>
            )}

            {!loading && !error && skuFeed.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[var(--color-pale-blue)] bg-white shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-[var(--color-ice-white)]">
                    <tr>
                      <th className="p-4">SKU</th>
                      <th className="p-4">Product Name</th>
                      <th className="p-4">Brand ID</th>
                      <th className="p-4">Category ID</th>
                      <th className="p-4">Size</th>
                      <th className="p-4">Shade</th>
                      <th className="p-4">Selling Price</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {skuFeed.map((variant, index) => (
                      <tr
                        key={`${variant.productId}-${variant.variantId || variant.sku || index}`}
                        className="border-t border-[var(--color-pale-blue)]"
                      >
                        <td className="p-4 font-medium">{variant.sku}</td>
                        <td className="p-4">{variant.productName}</td>
                        <td className="p-4">{variant.brandId}</td>
                        <td className="p-4">{variant.categoryId}</td>
                        <td className="p-4">{variant.size}</td>
                        <td className="p-4">{variant.shade || '-'}</td>
                        <td className="p-4">
                          ₹{Number(variant.sellingPrice).toLocaleString('en-IN')}
                        </td>
                        <td className="p-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              variant.isActive !== false
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {variant.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                        </td>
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