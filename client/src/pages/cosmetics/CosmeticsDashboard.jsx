import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import api, { getActiveTenant, getStoredUser } from '../../api.js';
import { usePermissions } from '../../context/PermissionContext';

const initialForm = {
  id: '',
  name: '',
  brandId: '',
  categoryId: '',
  description: '',
  variantId: '',
  sku: '',
  size: '',
  shade: '',
  sellingPrice: '',
};

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function CosmeticsDashboard({ role = 'Viewer' }) {
  const location = useLocation();
  const storedUser = getStoredUser() || {};
  const activeTenant = getActiveTenant();
  const {
    hasPermission,
    role: permissionRole,
    loading: permissionsLoading,
  } = usePermissions();

  const currentPath = location.pathname.replace(/\/+$/, '');
  const currentSection =
    currentPath === '/dashboard/cosmetics'
      ? 'dashboard'
      : currentPath.split('/').pop();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tenant, setTenant] = useState(activeTenant || null);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [formMessage, setFormMessage] = useState('');
  const [formError, setFormError] = useState('');

  const effectiveRole = String(
    permissionRole || storedUser.role || role || 'Viewer'
  );
  const displayRole =
    effectiveRole.charAt(0).toUpperCase() +
    effectiveRole.slice(1).toLowerCase();

  const canRead = hasPermission('cosmetics', 'read', '*');
  const canCreate = hasPermission('cosmetics', 'create', 'product');
  const canUpdate = hasPermission('cosmetics', 'update', '*');
  const canDelete = hasPermission('cosmetics', 'delete', '*');

  // Load tenant branding through the shared API client.
  useEffect(() => {
    let cancelled = false;

    const fetchTenant = async () => {
      try {
        const response = await api.get('/tenant/public-config');
        if (!cancelled) {
          setTenant(response.data?.tenant || response.data || activeTenant || null);
        }
      } catch (err) {
        console.error(
          'Tenant configuration error:',
          getErrorMessage(err, 'Failed to fetch tenant details.')
        );
      }
    };

    fetchTenant();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load products from the tenant-scoped workspace API.
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        const response = await api.get('/workspace/items');
        const payload = response.data;
        const items = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload)
              ? payload
              : [];

        if (!cancelled) {
          setProducts(items);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Unable to load Cosmetics products.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleEdit = (product) => {
    if (!canUpdate) return;

    const variant = product.variants?.[0] || {};

    setEditingProductId(product.id);
    setForm({
      id: product.id || '',
      name: product.name || '',
      brandId: product.brandId || '',
      categoryId: product.categoryId || '',
      description: product.description || '',
      variantId: variant.variantId || '',
      sku: variant.sku || '',
      size: variant.size || '',
      shade: variant.shade || '',
      sellingPrice: variant.sellingPrice ?? '',
    });

    setFormMessage('');
    setFormError('');
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormMessage('');
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const isEditing = Boolean(editingProductId);
    if (isEditing ? !canUpdate : !canCreate) {
      setFormError('You do not have permission to perform this action.');
      return;
    }

    setSubmitting(true);
    setFormMessage('');
    setFormError('');

    try {
      const productData = {
        name: form.name.trim(),
        brandId: form.brandId.trim(),
        categoryId: form.categoryId.trim(),
        description: form.description.trim(),
      };

      if (!productData.name || !productData.brandId || !productData.categoryId) {
        throw new Error('Please complete all required product fields.');
      }

      let response;

      if (isEditing) {
        response = await api.patch(
          `/workspace/items/${encodeURIComponent(editingProductId)}`,
          productData
        );
      } else {
        const sellingPrice = Number(form.sellingPrice);

        if (
          !form.id.trim() ||
          !form.variantId.trim() ||
          !form.sku.trim() ||
          !form.size.trim() ||
          form.sellingPrice === '' ||
          !Number.isFinite(sellingPrice) ||
          sellingPrice < 0
        ) {
          throw new Error('Please complete all required product and variant fields.');
        }

        response = await api.post('/workspace/items', {
          ...productData,
          id: form.id.trim(),
          variants: [
            {
              variantId: form.variantId.trim(),
              sku: form.sku.trim(),
              size: form.size.trim(),
              shade: form.shade.trim(),
              sellingPrice,
              isActive: true,
            },
          ],
        });
      }

      const savedProduct = response.data?.data || response.data?.item;

      if (!savedProduct) {
        throw new Error('The server did not return the saved product.');
      }

      if (isEditing) {
        setProducts((previous) =>
          previous.map((product) =>
            product.id === editingProductId ? savedProduct : product
          )
        );
        setFormMessage('Product updated successfully.');
      } else {
        setProducts((previous) => [
          savedProduct,
          ...previous.filter((product) => product.id !== savedProduct.id),
        ]);
        setFormMessage('Product created successfully.');
      }

      setForm(initialForm);
      setEditingProductId(null);
      setError('');
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to save product.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelEdit = () => {
    setForm(initialForm);
    setEditingProductId(null);
    setFormMessage('');
    setFormError('');
  };

  const handleDelete = async (product) => {
    if (!canDelete || !product?.id) return;

    const confirmed = window.confirm(
      `Delete product "${product.name || product.id}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingProductId(product.id);
    setFormMessage('');
    setFormError('');

    try {
      await api.delete(
        `/workspace/items/${encodeURIComponent(product.id)}`
      );
      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      );

      if (editingProductId === product.id) {
        setForm(initialForm);
        setEditingProductId(null);
      }

      setFormMessage('Product deleted successfully.');
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to delete product.'));
    } finally {
      setDeletingProductId(null);
    }
  };

  // Calculate live dashboard metrics
  const totalProducts = products.length;

  const totalBrands = new Set(
    products.map((product) => product.brandId).filter(Boolean)
  ).size;

  const totalCategories = new Set(
    products.map((product) => product.categoryId).filter(Boolean)
  ).size;

  const activeSKUs = products.reduce((total, product) => {
    const variants = Array.isArray(product.variants)
      ? product.variants
      : [];

    return (
      total +
      variants.filter(
        (variant) => variant.isActive !== false && variant.sku
      ).length
    );
  }, 0);

  // Prepare SKU feed
  const skuFeed = products.flatMap((product) =>
    (Array.isArray(product.variants) ? product.variants : []).map(
      (variant) => ({
        ...variant,
        productId: product.id,
        productName: product.name,
        brandId: product.brandId,
        categoryId: product.categoryId,
      })
    )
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

  const sectionTitles = {
    dashboard: 'Cosmetics Dashboard',
    products: 'Products',
    inventory: 'Inventory',
    orders: 'Orders',
    customers: 'Customers',
    reports: 'Reports',
    users: 'User Management',
    branding: 'Branding Settings',
  };

  const pageTitle = sectionTitles[currentSection] || 'Cosmetics Dashboard';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Navbar
        companyName={companyName}
        userName={storedUser.name || storedUser.email || 'User'}
        role={displayRole}
        subdomain={subdomain}
        logoUrl={logoUrl}
      />

      <div className="flex">
        <Sidebar
          role={displayRole}
          domain="cosmetics"
          companyName={companyName}
          subdomain={subdomain}
          logoUrl={logoUrl}
        />

        <main className="min-w-0 flex-1 p-6 md:p-8">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-navy)]">
              {pageTitle}
            </h1>

            <p className="mt-2 text-[var(--color-deep-blue)]">
              Welcome to your Cosmetics workspace.
            </p>
          </div>

          {permissionsLoading ? (
            <p className="mt-8 rounded-lg bg-white p-5 text-gray-600 shadow-sm">
              Checking your permissions...
            </p>
          ) : !canRead ? (
            <p className="mt-8 rounded-lg bg-red-50 p-5 text-red-700">
              You do not have permission to view the Cosmetics workspace.
            </p>
          ) : (
            <>
          {/* Dashboard Summary Cards */}
          {currentSection === 'dashboard' && (
            <>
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

              {/* Cosmetics SKU Feed */}
              <section className="mt-10">
                <h2 className="mb-5 text-2xl font-bold text-[var(--color-navy)]">
                  Cosmetics SKU Feed
                </h2>

                {loading && <p>Loading SKU records...</p>}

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
                              ₹
                              {Number(variant.sellingPrice).toLocaleString(
                                'en-IN'
                              )}
                            </td>

                            <td className="p-4">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  variant.isActive !== false
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {variant.isActive !== false
                                  ? 'Active'
                                  : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* Products Section */}
          {currentSection === 'products' && (
            <>
              {/* Product Creation and Editing Form */}
              {(canCreate || canUpdate) && (
              <section className="mt-8 rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-2xl font-bold text-[var(--color-navy)]">
                  {editingProductId ? 'Edit Product' : 'Add New Product'}
                </h2>

                {formMessage && (
                  <p className="mb-4 rounded-lg bg-green-50 p-3 text-green-700">
                    {formMessage}
                  </p>
                )}

                {formError && (
                  <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-600">
                    {formError}
                  </p>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Product ID *
                      </label>

                      <input
                        name="id"
                        value={form.id}
                        onChange={handleChange}
                        placeholder="COS003"
                        required
                        disabled={Boolean(editingProductId)}
                        className="w-full rounded-lg border p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Product Name *
                      </label>

                      <input
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Vitamin C Serum"
                        required
                        className="w-full rounded-lg border p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Brand ID *
                      </label>

                      <input
                        name="brandId"
                        value={form.brandId}
                        onChange={handleChange}
                        placeholder="BRAND001"
                        required
                        className="w-full rounded-lg border p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Category ID *
                      </label>

                      <input
                        name="categoryId"
                        value={form.categoryId}
                        onChange={handleChange}
                        placeholder="CAT001"
                        required
                        className="w-full rounded-lg border p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Variant ID *
                      </label>

                      <input
                        name="variantId"
                        value={form.variantId}
                        onChange={handleChange}
                        placeholder="VAR001"
                        required={!editingProductId}
                        disabled={Boolean(editingProductId)}
                        className="w-full rounded-lg border p-3 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        SKU *
                      </label>

                      <input
                        name="sku"
                        value={form.sku}
                        onChange={handleChange}
                        placeholder="SERUM-30ML"
                        required={!editingProductId}
                        disabled={Boolean(editingProductId)}
                        className="w-full rounded-lg border p-3 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Size *
                      </label>

                      <input
                        name="size"
                        value={form.size}
                        onChange={handleChange}
                        placeholder="30 ml"
                        required={!editingProductId}
                        disabled={Boolean(editingProductId)}
                        className="w-full rounded-lg border p-3 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Shade
                      </label>

                      <input
                        name="shade"
                        value={form.shade}
                        onChange={handleChange}
                        placeholder="Optional"
                        disabled={Boolean(editingProductId)}
                        className="w-full rounded-lg border p-3 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Selling Price (₹) *
                      </label>

                      <input
                        type="number"
                        name="sellingPrice"
                        value={form.sellingPrice}
                        onChange={handleChange}
                        placeholder="499"
                        min="0"
                        step="0.01"
                        required={!editingProductId}
                        disabled={Boolean(editingProductId)}
                        className="w-full rounded-lg border p-3 disabled:bg-gray-100"
                      />
                    </div>
                  </div>

                  {editingProductId && (
                    <p className="mt-3 text-sm text-gray-500">
                      Variant details cannot be changed in this product
                      editing form.
                    </p>
                  )}

                  <div className="mt-5">
                    <label className="mb-2 block text-sm font-medium">
                      Product Description
                    </label>

                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Enter product description..."
                      rows="3"
                      className="w-full rounded-lg border p-3"
                    />
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={submitting || (editingProductId ? !canUpdate : !canCreate)}
                      className="rounded-lg bg-[var(--color-navy)] px-6 py-3 font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {submitting
                        ? 'Saving Product...'
                        : editingProductId
                          ? 'Update Product'
                          : 'Add Product'}
                    </button>

                    {editingProductId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        disabled={submitting}
                        className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </section>
              )}

              {(formMessage || formError) && !(canCreate || canUpdate) && (
                <div className="mt-6">
                  {formMessage && (
                    <p className="rounded-lg bg-green-50 p-3 text-green-700">
                      {formMessage}
                    </p>
                  )}
                  {formError && (
                    <p className="rounded-lg bg-red-50 p-3 text-red-600">
                      {formError}
                    </p>
                  )}
                </div>
              )}

              {/* Cosmetics Products List */}
              <section className="mt-10">
                <h2 className="mb-5 text-2xl font-bold text-[var(--color-navy)]">
                  Cosmetics Products
                </h2>

                {loading ? (
                  <p className="rounded-lg bg-white p-5 text-gray-500 shadow-sm">
                    Loading products...
                  </p>
                ) : products.length === 0 ? (
                  <p className="rounded-lg bg-white p-5 text-gray-500 shadow-sm">
                    No products available yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[var(--color-pale-blue)] bg-white shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-[var(--color-ice-white)]">
                        <tr>
                          <th className="p-4">Product ID</th>
                          <th className="p-4">Product Name</th>
                          <th className="p-4">Brand ID</th>
                          <th className="p-4">Category ID</th>
                          <th className="p-4">Description</th>

                          {(canUpdate || canDelete) && (
                            <th className="p-4">Actions</th>
                          )}
                        </tr>
                      </thead>

                      <tbody>
                        {products.map((product) => (
                          <tr
                            key={product.id}
                            className="border-t border-[var(--color-pale-blue)]"
                          >
                            <td className="p-4">{product.id}</td>
                            <td className="p-4 font-medium">{product.name}</td>
                            <td className="p-4">{product.brandId}</td>
                            <td className="p-4">{product.categoryId}</td>
                            <td className="p-4">
                              {product.description || '-'}
                            </td>

                            {(canUpdate || canDelete) && (
                              <td className="p-4">
                                <div className="flex flex-wrap gap-2">
                                  {canUpdate && (
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(product)}
                                      className="rounded-lg bg-[var(--color-navy)] px-4 py-2 text-white hover:opacity-90"
                                    >
                                      Edit
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(product)}
                                      disabled={deletingProductId === product.id}
                                      className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
                                    >
                                      {deletingProductId === product.id
                                        ? 'Deleting...'
                                        : 'Delete'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* Other sections are not implemented yet */}
          {['inventory', 'orders', 'customers', 'reports', 'users', 'branding'].includes(
            currentSection
          ) && (
            <section className="mt-8 rounded-xl border border-[var(--color-pale-blue)] bg-white p-8 shadow-sm">
              <h2 className="text-xl font-semibold text-[var(--color-navy)]">
                {pageTitle}
              </h2>

              <p className="mt-3 text-gray-600">
                This section is under development.
              </p>
            </section>
          )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default CosmeticsDashboard;
