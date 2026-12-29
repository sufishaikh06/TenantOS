const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectMasterDB = require('../config/db');
const Tenant = require('../models/master/Tenant');

const buildTenantDbUri = (masterUri, dbName) => {
    const queryIndex = masterUri.indexOf('?');
    const base = queryIndex === -1 ? masterUri : masterUri.slice(0, queryIndex);
    const query = queryIndex === -1 ? '' : masterUri.slice(queryIndex + 1);
    const protocolEnd = base.indexOf('://');
    const searchFrom = protocolEnd === -1 ? 0 : protocolEnd + 3;
    const pathStart = base.indexOf('/', searchFrom);
    const hostPart = pathStart === -1 ? base : base.slice(0, pathStart);
    return `${hostPart}/${dbName}${query ? `?${query}` : ''}`;
};

const SEED_TENANTS = [
    {
        name: 'PhysicsWallah',
        subdomain: 'pw',
        domain: 'Education',
        dbName: 'tenant_pw',
        theme: {
            primaryColor: '#1E3A8A',
            secondaryColor: '#2563EB',
            accentColor: '#3B82F6',
            backgroundColor: '#EFF6FF',
            textColor: '#0F172A',
             logoUrl: '/logos/pw.svg',
        },
        isActive: true,
    },
    {
        name: 'Unacademy',
        subdomain: 'unacademy',
        domain: 'Education',
        dbName: 'tenant_unacademy',
        theme: {
            primaryColor: '#0F766E',
            secondaryColor: '#0D9488',
            accentColor: '#14B8A6',
            backgroundColor: '#F0FDFA',
            textColor: '#134E4A',
             logoUrl: '/logos/unacademy.svg',
        },
        isActive: true,
    },
    {
        name: 'Swiggy',
        subdomain: 'swiggy',
        domain: 'Food',
        dbName: 'tenant_swiggy',
        theme: {
            primaryColor: '#C2410C',
            secondaryColor: '#EA580C',
            accentColor: '#F97316',
            backgroundColor: '#FFF7ED',
            textColor: '#431407',
             logoUrl: '/logos/swiggy.svg',
        },
        isActive: true,
    },
    {
        name: 'Nykaa',
        subdomain: 'nykaa',
        domain: 'Cosmetics',
        dbName: 'tenant_nykaa',
        theme: {
            primaryColor: '#BE185D',
            secondaryColor: '#EC4899',
            accentColor: '#F472B6',
            backgroundColor: '#FDF2F8',
            textColor: '#500724',
             logoUrl: '/logos/nykaa.svg',
        },
        isActive: true,
    },
    {
        name: 'Zomato',
        subdomain: 'zomato',
        domain: 'Food',
        dbName: 'tenant_zomato',
        theme: {
            primaryColor: '#DC2626',
            secondaryColor: '#EF4444',
            accentColor: '#F87171',
            backgroundColor: '#FEF2F2',
            textColor: '#450A0A',
            logoUrl: '/logos/zomato.svg',
        },
        isActive: true,
    },
    {
        name: 'SUGAR Cosmetics',
        subdomain: 'sugar',
        domain: 'Cosmetics',
        dbName: 'tenant_sugar',
        theme: {
            primaryColor: '#6D28D9',
            secondaryColor: '#7C3AED',
            accentColor: '#8B5CF6',
            backgroundColor: '#F5F3FF',
            textColor: '#2E1065',
            logoUrl: '/logos/sugar.svg',
        },
        isActive: true,
    },
];

const seedTenants = async () => {
    const baseUri = process.env.TENANT_DB_BASE_URI || process.env.MASTER_DB_URI;

    if (!baseUri) {
        console.error('Fatal Error: MASTER_DB_URI is not defined in server/.env.');
        process.exit(1);
    }

    await connectMasterDB();

    try {
        for (const entry of SEED_TENANTS) {
            const { dbName, ...tenantFields } = entry;
            const tenantPayload = {
                ...tenantFields,
                dbUri: buildTenantDbUri(baseUri, dbName),
            };

            const savedTenant = await Tenant.findOneAndUpdate(
                { subdomain: tenantPayload.subdomain },
                { $set: { name: tenantPayload.name, subdomain: tenantPayload.subdomain, domain: tenantPayload.domain, dbUri: tenantPayload.dbUri, isActive: tenantPayload.isActive }, $setOnInsert: { theme: tenantPayload.theme } },
                {
                    upsert: true,
                    returnDocument: 'after',
                    runValidators: true,
                    setDefaultsOnInsert: true,
                }
            );

            console.log(`Seeded tenant: ${savedTenant.name} (${savedTenant.subdomain})`);
        }

        await Tenant.updateMany(
        { subdomain: { $in: ['nykaa-sufi', 'zomato-sufi', 'physics-wallah-sufi', 'lakme'] } },
            { $set: { isActive: false } },
        );

        console.log(`Completed seeding ${SEED_TENANTS.length} tenants into MasterDB.`);
    } catch (error) {
        console.error(`Tenant seeding failed: ${error.message}`);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

if (require.main === module) seedTenants();
module.exports = seedTenants;
