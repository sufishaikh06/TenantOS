const mongoose = require('mongoose');

// Cache of isolated Mongoose connections keyed by tenant subdomain
const tenantConnections = new Map();

/**
 * Returns an existing active Mongoose connection for the tenant,
 * or creates and caches a new isolated connection pool.
 */
const getTenantConnection = async (tenant) => {
    if (!tenant || !tenant.subdomain || !tenant.dbUri) {
        throw new Error('Invalid tenant configuration: subdomain and dbUri are required.');
    }

    const key = tenant.subdomain.toLowerCase().trim();

    if (tenantConnections.has(key)) {
        const existingConn = tenantConnections.get(key);
        // 1 = connected, 2 = connecting
        if (existingConn.readyState === 1 || existingConn.readyState === 2) {
            return existingConn;
        }
        tenantConnections.delete(key);
    }

    const conn = await mongoose
        .createConnection(tenant.dbUri, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
        })
        .asPromise();

    conn.on('error', (err) => {
        console.error(`[TenantDB:${key}] Connection error: ${err.message}`);
        tenantConnections.delete(key);
    });

    conn.on('disconnected', () => {
        console.warn(`[TenantDB:${key}] Disconnected; evicting from pool.`);
        tenantConnections.delete(key);
    });

    tenantConnections.set(key, conn);
    return conn;
};

/**
 * Gracefully closes all cached tenant connections (useful on server shutdown).
 */
const closeAllTenantConnections = async () => {
    const closePromises = Array.from(tenantConnections.values()).map((conn) =>
        conn.close()
    );
    await Promise.allSettled(closePromises);
    tenantConnections.clear();
};

module.exports = {
    getTenantConnection,
    closeAllTenantConnections,
};
