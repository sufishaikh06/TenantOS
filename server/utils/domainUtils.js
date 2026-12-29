const CANONICAL_DOMAINS = ['Food', 'Cosmetics', 'Education'];
const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'admin', 'localhost']);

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
        .slice(0, 63)
        .replace(/-+$/g, '');
    if (!slug || RESERVED_SUBDOMAINS.has(slug)) slug = 'workspace';
    return slug;
};

module.exports = { CANONICAL_DOMAINS, normalizeDomain, toDomainSlug, slugifySubdomain, RESERVED_SUBDOMAINS };
