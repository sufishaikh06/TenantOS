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
    const table = [];
    for (const tenant of tenants) {
      let tenantCreated = 0;
      let tenantExisting = 0;
      for (const definition of Object.values(SYSTEM_ROLES)) {
        const existing = await Role.exists({ tenantId: tenant._id, slug: definition.slug });
        const result = await Role.findOneAndUpdate(
          { tenantId: tenant._id, slug: definition.slug },
          { $setOnInsert: { tenantId: tenant._id, ...definition } },
          { upsert: true, returnDocument: 'after' },
        );
        if (!existing) { created += 1; tenantCreated += 1; } else tenantExisting += 1;
      }
      table.push(`${tenant.subdomain}: created=${tenantCreated}, existing=${tenantExisting}`);
    }
    table.forEach((line) => console.log(line));
    console.log(`Role seeding complete. Tenants checked: ${tenants.length}; roles created: ${created}; roles existing: ${tenants.length * Object.keys(SYSTEM_ROLES).length - created}.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) seedRoles().catch((error) => { console.error(`Role seeding failed: ${error.message}`); process.exitCode = 1; });
module.exports = seedRoles;
