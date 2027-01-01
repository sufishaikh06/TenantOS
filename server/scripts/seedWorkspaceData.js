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

const records = {
  pw: [
    { id: 'pw-lakshya-jee-2027', itemType: 'batch', name: 'Lakshya JEE 2027', examCategory: 'JEE', leadFaculty: 'Prof. Vikramaditya Nair', schedule: 'Mon-Sat 7:00 PM', enrolled: 1240, capacity: 1500, status: 'Live', domain: 'education' },
    { id: 'pw-neet-sankalp-2027', itemType: 'batch', name: 'Sankalp NEET 2027', examCategory: 'NEET', leadFaculty: 'Dr. Raghav Kulkarni', schedule: 'Tue-Sun 6:30 PM', enrolled: 980, capacity: 1200, status: 'Live', domain: 'education' },
    { id: 'pw-raghav-kulkarni', itemType: 'faculty', name: 'Dr. Raghav Kulkarni', subject: 'Physics', assignedHours: 24, maxHours: 30, rating: 4.9, activeBatches: 4, status: 'Active', domain: 'education' },
  ],
  unacademy: [
    { id: 'ua-aarambh-upsc-2027', itemType: 'batch', name: 'Aarambh UPSC CSE 2027', examCategory: 'UPSC', leadFaculty: 'Meera Krishnan', schedule: 'Mon-Fri 8:00 PM', enrolled: 920, capacity: 1200, status: 'Live', domain: 'education' },
    { id: 'ua-gate-machines', itemType: 'batch', name: 'GATE Mechanical Elevate', examCategory: 'GATE', leadFaculty: 'Arjun Menon', schedule: 'Sat-Sun 10:00 AM', enrolled: 640, capacity: 800, status: 'Upcoming', domain: 'education' },
    { id: 'ua-meera-krishnan', itemType: 'faculty', name: 'Meera Krishnan', subject: 'Indian Polity', assignedHours: 22, maxHours: 28, rating: 4.8, activeBatches: 3, status: 'Active', domain: 'education' },
  ],
  swiggy: [
    { id: 'sw-bengaluru-bites', name: 'Bengaluru Bites', category: 'Restaurant Partner', city: 'Bengaluru', orderVolume: 1840, slaMinutes: 32, deliveryTime: 29, rating: 4.7, status: 'Live', domain: 'food' },
    { id: 'sw-orange-kitchen', name: 'Orange Kitchen', category: 'Cloud Kitchen', city: 'Mumbai', orderVolume: 1260, slaMinutes: 28, deliveryTime: 26, rating: 4.5, status: 'Live', domain: 'food' },
  ],
  zomato: [
    { id: 'zo-delhi-darbar', name: 'Delhi Darbar House', category: 'Restaurant Partner', city: 'New Delhi', orderVolume: 1510, slaMinutes: 35, deliveryTime: 31, rating: 4.6, status: 'Live', domain: 'food' },
    { id: 'zo-coastal-leaf', name: 'Coastal Leaf', category: 'Premium Dining', city: 'Chennai', orderVolume: 870, slaMinutes: 40, deliveryTime: 37, rating: 4.8, status: 'At Risk', domain: 'food' },
  ],
  nykaa: [
    { id: 'NYK-SERUM-001', name: 'Vitamin C Serum', brandId: 'NYKAA', categoryId: 'SKINCARE', stock: 420, status: 'Active', domain: 'cosmetics', variants: [{ variantId: 'NYK-SERUM-001-30', sku: 'NYK-SERUM-30ML', size: '30 ml', sellingPrice: 499, isActive: true }] },
    { id: 'NYK-LIP-002', name: 'Matte Lip Crayon', brandId: 'NYKAA', categoryId: 'MAKEUP', stock: 285, status: 'Active', domain: 'cosmetics', variants: [{ variantId: 'NYK-LIP-002-RED', sku: 'NYK-LIP-RED', size: '3.5 g', shade: 'Ruby Rush', sellingPrice: 699, isActive: true }] },
  ],
  sugar: [
    { id: 'SUG-EYE-101', name: 'Blend The Rules Eyeshadow', brandId: 'SUGAR', categoryId: 'EYES', stock: 310, status: 'Active', domain: 'cosmetics', variants: [{ variantId: 'SUG-EYE-101-PLUM', sku: 'SUG-EYE-PLUM', size: '9 g', shade: 'Plum Yum', sellingPrice: 899, isActive: true }] },
    { id: 'SUG-FACE-202', name: 'Ace of Face Foundation', brandId: 'SUGAR', categoryId: 'FACE', stock: 190, status: 'Active', domain: 'cosmetics', variants: [{ variantId: 'SUG-FACE-202-30', sku: 'SUG-FACE-30ML', size: '30 ml', shade: 'Vanilla Latte', sellingPrice: 1099, isActive: true }] },
  ],
};

async function seedWorkspaceData() {
  await connectMasterDB();
  try {
    const tenants = await Tenant.find({ isActive: true, subdomain: { $in: Object.keys(records) } }).select('+dbUri subdomain domain');
    let processed = 0;
    for (const tenant of tenants) {
      const connection = await getTenantConnection(tenant);
      const Model = tenant.domain === 'Education'
        ? getEducationItemModel(connection)
        : tenant.domain === 'Food' ? getFoodItemModel(connection)
          : tenant.domain === 'Cosmetics' ? getCosmeticsProductModel(connection)
            : null;
      if (!Model) throw new Error(`Unsupported tenant domain for ${tenant.subdomain}.`);
      for (const record of records[tenant.subdomain] || []) {
        await Model.updateOne({ id: record.id }, { $setOnInsert: record }, { upsert: true });
        processed += 1;
      }
      console.log(`Seeded ${tenant.subdomain}: ${records[tenant.subdomain]?.length || 0} isolated records`);
    }
    console.log(`Workspace data seeding complete. Tenants checked: ${tenants.length}; records processed: ${processed}.`);
  } finally {
    await closeAllTenantConnections();
    await mongoose.disconnect();
  }
}

if (require.main === module) seedWorkspaceData().catch((error) => { console.error(`Workspace data seeding failed: ${error.message}`); process.exitCode = 1; });
module.exports = seedWorkspaceData;
