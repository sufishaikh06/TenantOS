const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const connectMasterDB = require('../config/db');
const Tenant = require('../models/master/Tenant');
const getFoodItemModel = require('../models/tenant/FoodWorkspaceItem');
const { getTenantConnection, closeAllTenantConnections } = require('../utils/connectionManager');

const FOOD_SEEDS = {
  swiggy: [
    { id: 'sw-meghana-foods', name: 'Meghana Foods - Koramangala', category: 'restaurant', status: 'Active', orderVolume: 1840, slaMinutes: 32, deliveryTime: 29, rating: 4.7, domain: 'food' },
    { id: 'sw-order-1001', name: 'Order #SW-1001 Chicken Biryani', category: 'order', status: 'Completed', price: 349, slaMinutes: 30, deliveryTime: 28, domain: 'food' },
  ],
  zomato: [
    { id: 'zo-behrouz-biryani', name: 'Behrouz Biryani - Jayanagar', category: 'restaurant', status: 'Active', orderVolume: 1510, slaMinutes: 35, deliveryTime: 31, rating: 4.6, domain: 'food' },
    { id: 'zo-order-2001', name: 'Order #ZM-2001 Butter Chicken Thali', category: 'order', status: 'Completed', price: 449, slaMinutes: 35, deliveryTime: 33, domain: 'food' },
  ],
};

async function main() {
  await connectMasterDB();
  try {
    for (const [subdomain, rows] of Object.entries(FOOD_SEEDS)) {
      const tenant = await Tenant.findOne({ subdomain, domain: 'Food', isActive: true }).select('+dbUri');
      if (!tenant) throw new Error(`Active Food tenant not found: ${subdomain}`);
      const connection = await getTenantConnection(tenant);
      const Model = getFoodItemModel(connection);
      for (const row of rows) await Model.updateOne({ id: row.id }, { $setOnInsert: row }, { upsert: true });
      console.log(`Seeded ${subdomain}: ${rows.length} Food records processed.`);
    }
  } finally {
    await closeAllTenantConnections();
    await mongoose.disconnect();
  }
}

if (require.main === module) main().catch((error) => { console.error(`Food data seeding failed: ${error.message}`); process.exitCode = 1; });
module.exports = main;
