const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });
const connectMasterDB = require('../config/db');
const Tenant = require('../models/master/Tenant');
const Role = require('../models/master/Role');
const { SYSTEM_ROLES } = require('../utils/permissionCatalog');

async function seedRoles() {
  await connectMasterDB();
  try {
    const tenants = await Tenant.find({ isActive: true }).select('_id subdomain');
    let created = 0;
    for (const tenant of tenants) {
      for (const definition of Object.values(SYSTEM_ROLES)) {
        const result = await Role.updateOne(
          { tenantId: tenant._id, slug: definition.slug },
          { $setOnInsert: { tenantId: tenant._id, ...definition } },
          { upsert: true },
        );
        if (result.upsertedCount) created += 1;
      }
    }
    console.log(`Role seeding complete. Tenants checked: ${tenants.length}; roles created: ${created}.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) seedRoles().catch((error) => { console.error(`Role seeding failed: ${error.message}`); process.exitCode = 1; });
module.exports = seedRoles;
