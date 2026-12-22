// server/scripts/verifyFoodIsolation.js
// Checks that seeded Food data lives only in its own tenant database.
// Run from the server folder:  node scripts/verifyFoodIsolation.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { getModels } = require('../models/tenant');

const SEED_TAG = 'day13-food-seed';
const DBS = ['tenant_swiggy', 'tenant_zomato', 'tenant_pw', 'tenant_nykaa', 'tenant_unacademy'];

(async () => {
  const uri = process.env.MASTER_DB_URI || process.env.MONGO_URI;
  const base = await mongoose.createConnection(uri).asPromise();
  let ok = true;
  const check = (label, pass) => {
    console.log(pass ? '✅' : '❌', label);
    if (!pass) ok = false;
  };

  try {
    const counts = {};
    const titles = {};

    for (const name of DBS) {
      const { WorkspaceItem } = getModels(base.useDb(name, { useCache: true }));
      const col = WorkspaceItem.collection;
      counts[name] = await col.countDocuments({ seedTag: SEED_TAG });
      titles[name] = (await col.find({ seedTag: SEED_TAG }).project({ title: 1 }).toArray()).map((d) => d.title);
    }

    console.log('Seeded item counts:', counts, '\n');

    check('tenant_swiggy has 10 seeded items', counts.tenant_swiggy === 10);
    check('tenant_zomato has 10 seeded items', counts.tenant_zomato === 10);
    check('tenant_pw has 0 Food items', counts.tenant_pw === 0);
    check('tenant_nykaa has 0 Food items', counts.tenant_nykaa === 0);
    check('tenant_unacademy has 0 Food items', counts.tenant_unacademy === 0);

    check(
      'no Zomato order (ZM-) inside tenant_swiggy',
      !titles.tenant_swiggy.some((t) => t.includes('#ZM-'))
    );
    check(
      'no Swiggy order (SW-) inside tenant_zomato',
      !titles.tenant_zomato.some((t) => t.includes('#SW-'))
    );

    // Each tenant must have its own separate database and collection.
    const admin = base.db.admin();
    const { databases } = await admin.listDatabases();
    const names = databases.map((d) => d.name);
    check('database tenant_swiggy exists', names.includes('tenant_swiggy'));
    check('database tenant_zomato exists', names.includes('tenant_zomato'));
  } catch (err) {
    console.error('Error:', err.message);
    ok = false;
  } finally {
    await base.close();
  }

  console.log(ok ? '\n✅ FOOD TENANT ISOLATION OK' : '\n❌ ISOLATION CHECK FAILED');
  process.exit(ok ? 0 : 1);
})();