const SUBJECTS = [
    'workspace',
    'branding',
    'users',
    'roles',
    'education',
    'food',
    'cosmetics',
    'billing',
    'usage',
];

const ACTIONS = ['create', 'read', 'update', 'delete', 'manage'];

const SUBJECT_SET = new Set([...SUBJECTS, '*']);
const ACTION_SET = new Set([...ACTIONS, '*']);
const RESOURCE_PATTERN = /^(\*|[a-z0-9][a-z0-9_-]*)$/;

const SYSTEM_ROLES = {
    admin: {
        name: 'Admin',
        slug: 'admin',
        description: 'Full access to workspace records, branding, users, roles, and billing.',
        isSystem: true,
        permissions: [{ subject: '*', action: 'manage', resource: '*' }],
    },
    manager: {
        name: 'Manager',
        slug: 'manager',
        description: 'Operational access to view records and create domain items without admin changes.',
        isSystem: true,
        permissions: [
            { subject: 'workspace', action: 'read', resource: '*' },
            { subject: 'workspace', action: 'create', resource: '*' },
            { subject: 'education', action: 'read', resource: '*' },
            { subject: 'education', action: 'create', resource: 'batch' },
            { subject: 'food', action: 'read', resource: '*' },
            { subject: 'food', action: 'create', resource: 'item' },
            { subject: 'cosmetics', action: 'read', resource: '*' },
            { subject: 'cosmetics', action: 'create', resource: 'product' },
            { subject: 'users', action: 'read', resource: '*' },
            { subject: 'roles', action: 'read', resource: '*' },
            { subject: 'branding', action: 'read', resource: '*' },
        ],
    },
    viewer: {
        name: 'Viewer',
        slug: 'viewer',
        description: 'Read-only access to workspace dashboards and tenant branding.',
        isSystem: true,
        permissions: [
            { subject: 'workspace', action: 'read', resource: '*' },
            { subject: 'education', action: 'read', resource: '*' },
            { subject: 'food', action: 'read', resource: '*' },
            { subject: 'cosmetics', action: 'read', resource: '*' },
            { subject: 'branding', action: 'read', resource: '*' },
        ],
    },
};

const ROLE_ALIASES = {
    owner: 'admin',
    superadmin: 'admin',
};

const normalizeToken = (value) => String(value || '').toLowerCase().trim();

const getDefaultPermissionsForRole = (roleSlug) => {
    const normalized = normalizeToken(roleSlug);
    const resolvedSlug = ROLE_ALIASES[normalized] || normalized;
    const role = SYSTEM_ROLES[resolvedSlug];
    return role ? role.permissions.map((rule) => ({ ...rule })) : [];
};

const matchesPermission = (rule, requiredSubject, requiredAction, requiredResource = '*') => {
    if (!rule || typeof rule !== 'object') return false;

    const ruleSubject = normalizeToken(rule.subject);
    const ruleAction = normalizeToken(rule.action);
    const ruleResource = normalizeToken(rule.resource || '*');

    const reqSubject = normalizeToken(requiredSubject);
    const reqAction = normalizeToken(requiredAction);
    const reqResource = normalizeToken(requiredResource || '*');

    const subjectOk = ruleSubject === '*' || ruleSubject === reqSubject;
    const actionOk = ruleAction === '*' || ruleAction === 'manage' || ruleAction === reqAction;
    const resourceOk = ruleResource === '*' || ruleResource === reqResource;

    return subjectOk && actionOk && resourceOk;
};

const hasPermission = (permissions, subject, action, resource = '*') =>
    Array.isArray(permissions) &&
    permissions.some((rule) => matchesPermission(rule, subject, action, resource));

const validatePermissionRules = (rules) => {
    if (!Array.isArray(rules)) {
        return {
            valid: false,
            errors: ['permissions must be an array of { subject, action, resource } objects.'],
            normalized: [],
        };
    }

    const errors = [];
    const normalized = [];

    rules.forEach((rule, index) => {
        if (!rule || typeof rule !== 'object') {
            errors.push(`permissions[${index}] must be an object.`);
            return;
        }

        const subject = normalizeToken(rule.subject);
        const action = normalizeToken(rule.action);
        const resource = normalizeToken(rule.resource === undefined ? '*' : rule.resource);

        if (!SUBJECT_SET.has(subject)) {
            errors.push(`permissions[${index}].subject "${subject}" is invalid.`);
        }
        if (!ACTION_SET.has(action)) {
            errors.push(`permissions[${index}].action "${action}" is invalid.`);
        }
        if (!RESOURCE_PATTERN.test(resource)) {
            errors.push(
                `permissions[${index}].resource "${resource}" must be "*" or lowercase alphanumeric with hyphens/underscores.`
            );
        }

        if (SUBJECT_SET.has(subject) && ACTION_SET.has(action) && RESOURCE_PATTERN.test(resource)) {
            normalized.push({ subject, action, resource });
        }
    });

    return {
        valid: errors.length === 0,
        errors,
        normalized,
    };
};

module.exports = {
    SUBJECTS,
    ACTIONS,
    RESOURCE_PATTERN,
    SYSTEM_ROLES,
    ROLE_ALIASES,
    normalizeToken,
    getDefaultPermissionsForRole,
    matchesPermission,
    hasPermission,
    validatePermissionRules,
};
