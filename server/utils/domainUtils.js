const CANONICAL_DOMAINS = ['Food', 'Cosmetics', 'Education'];
const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'admin', 'app', 'mail', 'static', 'assets', 'localhost', '127']);

const normalizeDomain = (value) => {
    const normalized = String(value || '').trim().toLowerCase();
    return CANONICAL_DOMAINS.find((domain) => domain.toLowerCase() === normalized) || null;
};

const toDomainSlug = (value) => {
    const domain = normalizeDomain(value);
    return domain ? domain.toLowerCase() : '';
};

const slugifySubdomain = (value) => {
    let slug = String(value || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
        .replace(/-+$/g, '');
    return slug;
};

const isValidSubdomain = (value) => {
    const candidate = String(value || '').trim().toLowerCase();
    return /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(candidate)
        && !RESERVED_SUBDOMAINS.has(candidate);
};

const extractSubdomainFromHost = (hostHeader) => {
    const host = String(hostHeader || '').trim().toLowerCase().replace(/^\[|\]$/g, '').split(':')[0];
    if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1' || /^\d+(?:\.\d+){3}$/.test(host)) return null;

    const baseDomain = String(process.env.TENANT_BASE_DOMAIN || process.env.BASE_DOMAIN || 'tenantos.com').trim().toLowerCase().replace(/^\.+|\.+$/g, '');
    let candidate = null;
    if (host.endsWith('.localhost')) {
        const labels = host.slice(0, -'.localhost'.length).split('.');
        if (labels.length === 1) candidate = labels[0];
    } else if (host.endsWith(`.${baseDomain}`) && host !== baseDomain) {
        const labels = host.slice(0, -(baseDomain.length + 1)).split('.');
        if (labels.length >= 1) candidate = labels[0];
    }
    return isValidSubdomain(candidate) ? candidate : null;
};

const buildTenantDbUri = (baseUri, subdomain) => {
    if (!String(baseUri || '').trim() || !isValidSubdomain(subdomain)) {
        throw new Error('A valid base URI and tenant subdomain are required.');
    }
    const uri = String(baseUri).trim();
    const queryIndex = uri.indexOf('?');
    const base = queryIndex === -1 ? uri : uri.slice(0, queryIndex);
    const query = queryIndex === -1 ? '' : uri.slice(queryIndex);
    const protocolEnd = base.indexOf('://');
    const searchFrom = protocolEnd === -1 ? 0 : protocolEnd + 3;
    const slashIndex = base.indexOf('/', searchFrom);
    const hostPart = slashIndex === -1 ? base : base.slice(0, slashIndex);
    return `${hostPart}/tenant_${String(subdomain).toLowerCase()}${query}`;
};

const sanitizeTenantForClient = (tenant) => {
    const id = String(tenant?._id || tenant?.id || '');
    const theme = tenant?.theme || {};
    return {
        id,
        _id: id,
        name: tenant?.name || '',
        subdomain: tenant?.subdomain || '',
        domain: tenant?.domain || '',
        isActive: tenant?.isActive !== false,
        theme: {
            primaryColor: theme.primaryColor || '#223A5E',
            secondaryColor: theme.secondaryColor || '#335484',
            accentColor: theme.accentColor || '#4A7AB5',
            backgroundColor: theme.backgroundColor || '#F3F8FD',
            textColor: theme.textColor || '#16263E',
            logoUrl: theme.logoUrl || '',
            brandName: theme.brandName || '',
        },
    };
};

module.exports = {
    CANONICAL_DOMAINS,
    RESERVED_SUBDOMAINS,
    normalizeDomain,
    toDomainSlug,
    slugifySubdomain,
    isValidSubdomain,
    extractSubdomainFromHost,
    buildTenantDbUri,
    sanitizeTenantForClient,
};
