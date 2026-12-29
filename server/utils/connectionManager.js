const mongoose = require('mongoose');

const tenantConnections = new Map();
const MAX_TENANT_CONNECTIONS = Math.max(1, Number(process.env.MAX_TENANT_CONNECTIONS || 50));

async function evictIfNeeded() {
  if (tenantConnections.size < MAX_TENANT_CONNECTIONS) return;
  const oldest = Array.from(tenantConnections.entries())
    .filter(([, entry]) => entry.connection.readyState !== 2)
    .sort(([, a], [, b]) => a.lastUsedAt - b.lastUsedAt)[0];
  if (!oldest) return;
  tenantConnections.delete(oldest[0]);
  await oldest[1].connection.close().catch(() => {});
}

async function getTenantConnection(tenantOrUri, subdomainArg) {
  const tenant = typeof tenantOrUri === 'string' ? { dbUri: tenantOrUri, subdomain: subdomainArg } : tenantOrUri;
  const subdomain = String(tenant?.subdomain || '').trim().toLowerCase();
  const dbUri = String(tenant?.dbUri || '').trim();
  if (!subdomain || !dbUri) throw new Error('Invalid tenant configuration: subdomain and dbUri are required.');

  const existing = tenantConnections.get(subdomain);
  if (existing && existing.dbUri === dbUri && (existing.connection.readyState === 1 || existing.connection.readyState === 2)) {
    existing.lastUsedAt = Date.now();
    return existing.promise;
  }
  if (existing) {
    tenantConnections.delete(subdomain);
    await existing.connection.close().catch(() => {});
  }
  await evictIfNeeded();

  const connection = mongoose.createConnection(dbUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 });
  const entry = { connection, dbUri, lastUsedAt: Date.now(), promise: null };
  entry.promise = connection.asPromise().catch(async (error) => {
    if (tenantConnections.get(subdomain) === entry) tenantConnections.delete(subdomain);
    await connection.close().catch(() => {});
    throw error;
  });
  tenantConnections.set(subdomain, entry);
  connection.on('error', (error) => {
    console.error(`[TenantDB:${subdomain}] Connection error: ${error.message}`);
    if (tenantConnections.get(subdomain) === entry) tenantConnections.delete(subdomain);
  });
  connection.on('disconnected', () => {
    if (tenantConnections.get(subdomain) === entry) tenantConnections.delete(subdomain);
  });
  return entry.promise;
}

async function closeAllTenantConnections() {
  await Promise.allSettled(Array.from(tenantConnections.values()).map((entry) => entry.connection.close()));
  tenantConnections.clear();
}

module.exports = { getTenantConnection, closeAllTenantConnections };
