require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectMasterDB = require('./config/db');
const { resolveTenant, resolveTenantRegistry } = require('./middleware/tenantResolver');
const workspaceRoutes = require('./routes/workspaceRoutes');
const authRoutes = require('./routes/authRoutes');
const app = express();
const PORT = process.env.PORT || 5000;
const tenantAdminRoutes = require('./routes/tenantAdminRoutes');
const rbacRoutes = require('./routes/rbacRoutes');
const billingRoutes = require('./routes/billingRoutes');
const { closeAllTenantConnections } = require('./utils/connectionManager');
const mongoose = require('mongoose');



const allowedOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  const devWildcard = /^https?:\/\/([a-z0-9-]+\.)?localhost(?::\d+)?$/i;
  const configured = String(process.env.CLIENT_URL || '').split(',').map((value) => value.trim()).filter(Boolean);
  const configuredBase = String(process.env.TENANT_BASE_DOMAIN || process.env.BASE_DOMAIN || '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
  const productionWildcard = configuredBase ? new RegExp(`^https?:\\/\\/([a-z0-9-]+\\.)?${configuredBase.replace(/\./g, '\\.')}(?::\\d+)?$`, 'i') : null;
  if (devWildcard.test(origin) || (productionWildcard && productionWildcard.test(origin)) || configured.includes(origin)) return callback(null, true);
  return callback(new Error('Origin is not allowed by CORS'));
};

app.use(cors({
  origin: allowedOrigin,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-subdomain', 'X-Tenant-Host'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', authRoutes);
app.use('/api/workspace', resolveTenant, workspaceRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'TenantOS Master API',
    timestamp: new Date().toISOString(),
    masterDbState: mongoose.connection.readyState,
    masterDbName: mongoose.connection.name || null,
  });
});

app.get('/api/tenant/public-config', resolveTenantRegistry, (req, res) => {
  const { name, subdomain, domain, theme } = req.tenant;
  res.status(200).json({
    success: true,
    tenant: {
      name,
      subdomain,
      domain,
      theme,
    },
  });
});

app.use('/api/tenant', tenantAdminRoutes);
app.use('/api/rbac', rbacRoutes);
app.use('/api/billing', billingRoutes);

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ success: false, message: 'API route not found.' });
  return next();
});
app.use((error, req, res, next) => {
  console.error(`[Server] ${error.message}`);
  if (res.headersSent) return next(error);
  return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : 'Internal server error.' });
});


const startServer = async () => {
  await connectMasterDB();
  const server = app.listen(PORT, () => {
    console.log(`TenantOS server running on port ${PORT}`);
  });
   const shutdown = async () => { await closeAllTenantConnections(); await mongoose.disconnect(); server.close(() => process.exit(0)); };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
};

if (require.main === module) startServer();

module.exports = app;
