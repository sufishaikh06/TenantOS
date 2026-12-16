// server/models/tenant/verifyModels.js
// Proves the model factories are bound to the tenant DB they were given,
// and that data written for one tenant never shows up in another.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { getModels } = require('./index');

const MARK = 'DAY8-ISOLATION-TEST';

(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const base = await mongoose.createConnection(uri).asPromise();

  const swiggyDb = base.useDb('tenant_swiggy', { useCache: true });
  const pwDb = base.useDb('tenant_pw', { useCache: true });

  const swiggy = getModels(swiggyDb);
  const pw = getModels(pwDb);

  let ok = true;
  const check = (label, pass) => {
    console.log(pass ? '✅' : '❌', label);
    if (!pass) ok = false;
  };

  try {
    // 1. Each model must be bound to its own database
    check('swiggy User  -> tenant_swiggy', swiggy.User.db.name === 'tenant_swiggy');
    check('swiggy Item  -> tenant_swiggy', swiggy.WorkspaceItem.db.name === 'tenant_swiggy');
    check('pw User      -> tenant_pw', pw.User.db.name === 'tenant_pw');
    check('pw Item      -> tenant_pw', pw.WorkspaceItem.db.name === 'tenant_pw');

    // 2. Calling the factory twice must reuse the model, not redefine it
    const again = getModels(swiggyDb);
    check('factory reuses the cached model', again.WorkspaceItem === swiggy.WorkspaceItem);

    // 3. Write to swiggy only (raw insert, so schema required-fields don't matter)
    await swiggy.WorkspaceItem.collection.deleteMany({ title: MARK });
    await swiggy.WorkspaceItem.collection.insertOne({ title: MARK, createdAt: new Date() });

    const inSwiggy = await swiggy.WorkspaceItem.collection.countDocuments({ title: MARK });
    const inPw = await pw.WorkspaceItem.collection.countDocuments({ title: MARK });

    check(`tenant_swiggy has the record (found ${inSwiggy}, expected 1)`, inSwiggy === 1);
    check(`tenant_pw does NOT have it (found ${inPw}, expected 0)`, inPw === 0);
  } catch (err) {
    console.error('Error:', err.message);
    ok = false;
  } finally {
    await swiggy.WorkspaceItem.collection.deleteMany({ title: MARK }).catch(() => {});
    await base.close();
  }

  console.log(ok ? '\n✅ ISOLATION OK' : '\n❌ ISOLATION FAILED');
  process.exit(ok ? 0 : 1);
})();