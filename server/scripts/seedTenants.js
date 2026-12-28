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
            secondaryColor: '#3B82F6',
            accentColor: '#60A5FA',
            backgroundColor: '#EFF6FF',
            textColor: '#0F172A',
            logoUrl: '',
        },
        isActive: true,
    },
    {
        name: 'Unacademy',
        subdomain: 'unacademy',
        domain: 'Education',
        dbName: 'tenant_unacademy',
        theme: {
            primaryColor: '#047857',
            secondaryColor: '#10B981',
            accentColor: '#34D399',
            backgroundColor: '#ECFDF5',
            textColor: '#064E3B',
            logoUrl: '',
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
            secondaryColor: '#F97316',
            accentColor: '#FB923C',
            backgroundColor: '#FFF7ED',
            textColor: '#431407',
            logoUrl: '',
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
            logoUrl: '',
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
                { $set: tenantPayload },
                {
                    upsert: true,
                    returnDocument: 'after',
                    runValidators: true,
                    setDefaultsOnInsert: true,
                }
            );

            console.log(
                `Seeded tenant: ${savedTenant.name} (${savedTenant.subdomain}) -> ${dbName}`
            );
        }

        console.log(`Completed seeding ${SEED_TENANTS.length} tenants into MasterDB.`);
    } catch (error) {
        console.error(`Tenant seeding failed: ${error.message}`);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedTenants();
