const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });
const connectMasterDB = require('../config/db');
const Tenant = require('../models/master/Tenant');
const { getTenantConnection, closeAllTenantConnections } = require('../utils/connectionManager');
const getEducationItemModel = require('../models/tenant/EducationItem');
const getFoodItemModel = require('../models/tenant/FoodWorkspaceItem');
const getCosmeticsProductModel = require('../models/tenant/CosmeticsProduct');

const education = {
  pw: [
    { id: 'pw-lakshya-2027', itemType: 'batch', name: 'Lakshya JEE 2027', examCategory: 'JEE', leadFaculty: 'Prof. Vikramaditya Nair', schedule: 'Mon-Sat 7:00 PM', enrolled: 1240, capacity: 1500, status: 'Live', domain: 'education' },
    { id: 'pw-raghav', itemType: 'faculty', name: 'Dr. Raghav Kulkarni', subject: 'Physics', assignedHours: 24, maxHours: 30, rating: 4.9, activeBatches: 4, status: 'Active', domain: 'education' },
  ],
  unacademy: [
    { id: 'ua-aarambh-upsc', itemType: 'batch', name: 'Aarambh UPSC CSE GS 2027', examCategory: 'UPSC', leadFaculty: 'Prof. Meera Krishnan', schedule: 'Mon-Sat 8:00 PM', enrolled: 920, capacity: 1200, status: 'Live', domain: 'education' },
    { id: 'ua-meera', itemType: 'faculty', name: 'Prof. Meera Krishnan', subject: 'Indian Polity', assignedHours: 22, maxHours: 28, rating: 4.9, activeBatches: 4, status: 'Active', domain: 'education' },
  ],
};

const food = [{ id: 'swiggy-main-menu', name: 'Swiggy Marketplace Menu', category: 'Operations', description: 'Seeded food workspace operations item', status: 'Active', domain: 'food' }];
const cosmetics = [{ id: 'NYK-SERUM-001', name: 'Vitamin C Serum', brandId: 'NYKAA', categoryId: 'SKINCARE', description: 'Seeded cosmetics product', variants: [{ variantId: 'NYK-SERUM-001-30', sku: 'SERUM-30ML', size: '30 ml', sellingPrice: 499, isActive: true }] }];

async function seedWorkspaceData() {
  await connectMasterDB();
  try {
    const tenants = await Tenant.find({ subdomain: { $in: ['pw', 'unacademy', 'swiggy', 'nykaa'] } }).select('+dbUri subdomain domain');
    let upserted = 0;
    for (const tenant of tenants) {
      const connection = await getTenantConnection(tenant);
      let Model; let records = [];
      if (tenant.domain === 'Education') { Model = getEducationItemModel(connection); records = education[tenant.subdomain] || []; }
      if (tenant.domain === 'Food') { Model = getFoodItemModel(connection); records = food; }
      if (tenant.domain === 'Cosmetics') { Model = getCosmeticsProductModel(connection); records = cosmetics; }
      for (const record of records) { await Model.updateOne({ id: record.id }, { $setOnInsert: record }, { upsert: true }); upserted += 1; }
    }
    console.log(`Workspace data seeding complete. Tenants checked: ${tenants.length}; records processed: ${upserted}.`);
  } finally { await closeAllTenantConnections(); await mongoose.disconnect(); }
}
seedWorkspaceData().catch((error) => { console.error(`Workspace data seeding failed: ${error.message}`); process.exitCode = 1; });
