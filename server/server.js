require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectMasterDB = require('./config/db');
const { resolveTenant } = require('./middleware/tenantResolver');
const workspaceRoutes = require('./routes/workspaceRoutes');
const authRoutes = require('./routes/authRoutes');
const app = express();
const PORT = process.env.PORT || 5000;
const tenantAdminRoutes = require('./routes/tenantAdminRoutes');
const rbacRoutes = require('./routes/rbacRoutes');
const { closeAllTenantConnections } = require('./utils/connectionManager');



const allowedOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  const devWildcard = /^https?:\/\/([a-z0-9-]+\.)?localhost(?::\d+)?$/i;
  const configured = String(process.env.CLIENT_URL || '').split(',').map((value) => value.trim()).filter(Boolean);
  if (devWildcard.test(origin) || configured.includes(origin)) return callback(null, true);
  return callback(new Error('Origin is not allowed by CORS'));
};

app.use(cors({
  origin: allowedOrigin,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-subdomain', 'X-Tenant-Host'],
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', authRoutes);
app.use('/api/workspace', resolveTenant, workspaceRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'TenantOS Master API',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/tenant/public-config', resolveTenant, (req, res) => {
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


const startServer = async () => {
  await connectMasterDB();
  const server = app.listen(PORT, () => {
    console.log(`TenantOS server running on port ${PORT}`);
  });
  const shutdown = async () => { await closeAllTenantConnections(); await require('mongoose').disconnect(); server.close(() => process.exit(0)); };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
};

startServer();
