require('dotenv').config();

const cors = require('cors');
const express = require('express');
const connectMasterDb = require('./config/db');
const { resolveTenant } = require('./middleware/tenantResolver');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'TenantOS API' });
});

app.get('/api/tenant/public-config', resolveTenant, (req, res) => {
  res.json({
    name: req.tenant.name,
    subdomain: req.tenant.subdomain,
    domain: req.tenant.domain,
    theme: req.tenant.theme,
  });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: 'Internal server error' });
});

async function startServer() {
  await connectMasterDb();
  app.listen(port, () => {
    console.log(`TenantOS API listening on port ${port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Unable to start TenantOS API', error);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
