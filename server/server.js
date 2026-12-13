require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectMasterDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'TenantOS Master API',
    timestamp: new Date().toISOString(),
  });
});

const startServer = async () => {
  await connectMasterDB();
  app.listen(PORT, () => {
    console.log(`TenantOS server running on port ${PORT}`);
  });
};

startServer();
