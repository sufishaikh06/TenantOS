const Tenant = require('../models/master/Tenant');
const { normalizeDomain, slugifySubdomain } = require('./domainUtils');

const DOMAIN_LABELS = {
  food: 'Food',
  cosmetics: 'Cosmetics',
  education: 'Education',
};

function buildTenantDbUri(baseUri, databaseName) {
  if (!baseUri) {
    throw new Error('Set TENANT_DB_BASE_URI or MASTER_DB_URI in server/.env before provisioning tenant workspaces.');
  }

  const queryIndex = baseUri.indexOf('?');
  const base = queryIndex === -1 ? baseUri : baseUri.slice(0, queryIndex);
  const query = queryIndex === -1 ? '' : baseUri.slice(queryIndex + 1);
  const protocolEnd = base.indexOf('://');
  const searchFrom = protocolEnd === -1 ? 0 : protocolEnd + 3;
  const pathStart = base.indexOf('/', searchFrom);
  const hostPart = pathStart === -1 ? base : base.slice(0, pathStart);

  return `${hostPart}/${databaseName}${query ? `?${query}` : ''}`;
}

async function provisionTenantForAccount(account) {
  if (!account || !account.subdomain || !account.companyName || !account.domain) {
    throw new Error('Cannot provision a tenant without company name, subdomain and business domain.');
  }

  const subdomain = slugifySubdomain(account.subdomain);
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain)) {
    throw new Error('The account subdomain is invalid. Use only lowercase letters, numbers and hyphens.');
  }

  const domain = normalizeDomain(account.domain);
  if (!domain) {
    throw new Error(`Unsupported business domain "${account.domain}".`);
  }

  const existingQuery = Tenant.findOne({ subdomain });
  const existing = typeof existingQuery.select === 'function'
    ? await existingQuery.select('+dbUri')
    : await existingQuery;
  if (existing) {
    if (existing.name !== account.companyName || existing.domain !== domain) {
      throw new Error(`Subdomain "${subdomain}" is already assigned to a different tenant. Contact the project administrator.`);
    }
    if (!existing.dbUri) {
      throw new Error(`Tenant "${subdomain}" exists but has no database URI. Contact the project administrator.`);
    }
    if (!existing.isActive) throw new Error(`Tenant "${subdomain}" is inactive. Contact the project administrator.`);
    return existing;
  }

  const baseUri = process.env.TENANT_DB_BASE_URI || process.env.MASTER_DB_URI;
  const dbName = `tenant_${subdomain.replace(/-/g, '_')}`;
  const dbUri = buildTenantDbUri(baseUri, dbName);

  const tenant = new Tenant({
    name: account.companyName,
    subdomain,
    domain,
    dbUri,
    theme: {
      primaryColor: '#223A5E',
      brandName: account.companyName,
      logoUrl: '',
    },
    isActive: true,
  });

  try {
    await tenant.save();
    return tenant;
  } catch (error) {
    if (error.code !== 11000) throw error;
    const duplicateQuery = Tenant.findOne({ subdomain });
    const duplicate = typeof duplicateQuery.select === 'function' ? await duplicateQuery.select('+dbUri') : await duplicateQuery;
    if (!duplicate) throw error;
    return duplicate;
  }
}

module.exports = { buildTenantDbUri, provisionTenantForAccount };
