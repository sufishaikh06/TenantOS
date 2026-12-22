// server/scripts/seedFoodData.js
// Seeds realistic Food tenant data into each tenant's OWN database.
//   swiggy -> tenant_swiggy
//   zomato -> tenant_zomato
// Safe to run many times: it removes its own earlier records first.
//
// Run from the server folder:  node scripts/seedFoodData.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { getModels } = require('../models/tenant');

const SEED_TAG = 'day13-food-seed';

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000);

// [title, type, status, amount, slaMinutes, minutesAgo, assignedTo]
const SWIGGY = [
  ['Meghana Foods - Koramangala', 'restaurant', 'active', 0, 0, 5000, 'Anita'],
  ['Truffles - Indiranagar', 'restaurant', 'active', 0, 0, 4800, 'Anita'],
  ['Biryani Blues - HSR', 'restaurant', 'pending', 0, 0, 3000, 'Karthik'],
  ['Order #SW-1001 Chicken Biryani', 'order', 'completed', 349, 30, 240, 'Ravi'],
  ['Order #SW-1002 Masala Dosa Combo', 'order', 'completed', 189, 25, 200, 'Ravi'],
  ['Order #SW-1003 Paneer Butter Masala', 'order', 'delayed', 420, 30, 95, 'Suresh'],
  ['Order #SW-1004 Veg Burger Meal', 'order', 'active', 259, 20, 18, 'Suresh'],
  ['Order #SW-1005 Pepperoni Pizza', 'order', 'pending', 599, 35, 8, 'Divya'],
  ['Order #SW-1006 Filter Coffee x4', 'order', 'cancelled', 160, 15, 60, 'Divya'],
  ['Delivery run - Whitefield', 'delivery', 'active', 0, 40, 25, 'Mohan'],
];

const ZOMATO = [
  ['Behrouz Biryani - Jayanagar', 'restaurant', 'active', 0, 0, 5200, 'Priyanka'],
  ['Pizza Hut - MG Road', 'restaurant', 'active', 0, 0, 4700, 'Priyanka'],
  ['Empire Restaurant - BTM', 'restaurant', 'pending', 0, 0, 2900, 'Imran'],
  ['Order #ZM-2001 Butter Chicken Thali', 'order', 'completed', 449, 35, 260, 'Arjun'],
  ['Order #ZM-2002 Hakka Noodles', 'order', 'completed', 229, 25, 210, 'Arjun'],
  ['Order #ZM-2003 Mutton Biryani', 'order', 'delayed', 520, 30, 110, 'Imran'],
  ['Order #ZM-2004 Margherita Pizza', 'order', 'active', 329, 30, 22, 'Neha'],
  ['Order #ZM-2005 Gulab Jamun x6', 'order', 'pending', 149, 20, 6, 'Neha'],
  ['Order #ZM-2006 Cold Coffee', 'order', 'cancelled', 120, 15, 70, 'Neha'],
  ['Delivery run - Electronic City', 'delivery', 'active', 0, 45, 30, 'Dev'],
];

const TENANTS = [
  { subdomain: 'swiggy', dbName: 'tenant_swiggy', rows: SWIGGY, domain: 'swiggy.com' },
  { subdomain: 'zomato', dbName: 'tenant_zomato', rows: ZOMATO, domain: 'zomato.com' },
];

function toDocument(row, tenant) {
  const [title, type, status, amount, slaMinutes, ago, assignedTo] = row;
  const when = minutesAgo(ago);
  return {
    title,
    type,
    status,
    amount,
    slaMinutes,
    assignedTo,
    tenantId: tenant.subdomain,
    seedTag: SEED_TAG,
    createdAt: when,
    updatedAt: when,
  };
}

async function seedTenant(base, tenant) {
  const conn = base.useDb(tenant.dbName, { useCache: true });
  const { User, WorkspaceItem } = getModels(conn);

  // 1. Workspace items (raw insert so the schema's required fields don't block it)
  await WorkspaceItem.collection.deleteMany({ seedTag: SEED_TAG });
  const docs = tenant.rows.map((row) => toDocument(row, tenant));
  await WorkspaceItem.collection.insertMany(docs);

  // 2. One admin and one manager so you can test the role-based UI
    const people = [
    { name: `${tenant.subdomain} Admin`, email: `admin@${tenant.domain}`, role: 'admin' },
    {
      name: `${tenant.subdomain} Manager`,
      email: `manager@${tenant.domain}`,
      role: 'manager',
      outletId: `${tenant.subdomain}-outlet-1`, // managers must belong to an outlet
    },
  ];
  for (const p of people) {
    const exists = await User.findOne({ email: p.email });
    if (!exists) await User.create({ ...p, password: 'Test@123' });
  }

  const itemCount = await WorkspaceItem.collection.countDocuments({ seedTag: SEED_TAG });
  console.log(`✅ ${tenant.dbName}: ${itemCount} items in "${WorkspaceItem.collection.name}"`);
}

(async () => {
  const uri = process.env.MASTER_DB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.error('MASTER_DB_URI is not set in server/.env');
    process.exit(1);
  }
  const base = await mongoose.createConnection(uri).asPromise();
  try {
    for (const tenant of TENANTS) {
      await seedTenant(base, tenant);
    }
    console.log('\nSeeding finished.');
    console.log('Logins (password Test@123): admin@swiggy.com, manager@swiggy.com, admin@zomato.com, manager@zomato.com');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await base.close();
  }
})();