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



app.use(cors());
app.use(express.json());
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
  app.listen(PORT, () => {
    console.log(`TenantOS server running on port ${PORT}`);
  });
};

startServer();
