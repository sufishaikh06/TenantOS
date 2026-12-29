const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });
const connectMasterDB = require('../config/db');
const Tenant = require('../models/master/Tenant');
const { getTenantConnection } = require('../utils/connectionManager');
const getFoodItemModel = require('../models/tenant/FoodWorkspaceItem');

const foodRows = [
  { id: 'food-menu-bengaluru-bites', name: 'Bengaluru Bites', category: 'Restaurant Partner', status: 'Active', domain: 'food', orderVolume: 1840, slaMinutes: 32, deliveryTime: 29, rating: 4.7 },
  { id: 'food-menu-orange-kitchen', name: 'Orange Kitchen', category: 'Cloud Kitchen', status: 'Active', domain: 'food', orderVolume: 1260, slaMinutes: 28, deliveryTime: 26, rating: 4.5 },
];

async function seedFood() {
  const subdomain = String(process.argv[2] || 'swiggy').trim().toLowerCase();
  await connectMasterDB();
  try {
    const tenant = await Tenant.findOne({ subdomain, domain: 'Food', isActive: true }).select('+dbUri');
    if (!tenant) throw new Error(`Active Food tenant not found for subdomain "${subdomain}".`);
    const connection = await getTenantConnection(tenant);
    const Model = getFoodItemModel(connection);
    for (const row of foodRows.map((item) => ({ ...item, id: `${subdomain}-${item.id}` }))) {
      await Model.updateOne({ id: row.id }, { $setOnInsert: row }, { upsert: true });
    }
    console.log(`Food seed complete for ${subdomain}: ${foodRows.length} records processed.`);
  } finally {
    await require('../utils/connectionManager').closeAllTenantConnections();
    await mongoose.disconnect();
  }
}

if (require.main === module) seedFood().catch((error) => { console.error(`Food seed failed: ${error.message}`); process.exitCode = 1; });
module.exports = seedFood;
