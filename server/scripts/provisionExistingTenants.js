const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectMasterDB = require('../config/db');
const Account = require('../models/master/Account');
const { provisionTenantForAccount } = require('../utils/tenantProvisioning');

async function provisionExistingTenants() {
  let createdOrFound = 0;
  let failed = 0;

  await connectMasterDB();

  try {
    const accounts = await Account.find({
      isEmailVerified: true,
      registrationStatus: 'active',
    });

    console.log(`Found ${accounts.length} active account(s) to check.`);

    for (const account of accounts) {
      try {
        const tenant = await provisionTenantForAccount(account);
        createdOrFound += 1;
        console.log(`Workspace ready: ${tenant.subdomain} (${tenant.domain})`);
      } catch (error) {
        failed += 1;
        console.error(`Could not provision ${account.subdomain}: ${error.message}`);
      }
    }

    console.log(`Finished. Ready: ${createdOrFound}; failed: ${failed}.`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) provisionExistingTenants().catch(async (error) => {
  console.error(`Tenant provisioning failed: ${error.message}`);
  process.exitCode = 1;
  await mongoose.disconnect().catch(() => {});
});

module.exports = provisionExistingTenants;
