// server/models/tenant/User.js
// Tenant-scoped User model.
//
// Every tenant (company) has its own isolated database. Sufi's tenantResolver
// middleware attaches that database connection to the request as `req.tenantDb`.
// So instead of exporting one global model, this file exports a function that
// builds the User model on the connection it is given.
//
// Usage (later, in authRoutes.js and controllers):
//   const getUserModel = require('../models/tenant/User');
//   const User = getUserModel(req.tenantDb);
//   const user = await User.findOne({ email });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['admin', 'manager', 'viewer'];
const STATUSES = ['active', 'inactive'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [80, 'Name cannot be longer than 80 characters'],
    },

    // Company email ID used to log in. Unique inside this tenant's database only.
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },

    // Stored as a bcrypt hash. Hidden from query results unless asked for with
    // .select('+password') (for example during login).
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },

    // admin: full access, manager: outlet operations, viewer: read-only.
    // Values are stored in lowercase, so "Viewer" is saved as "viewer".
        role: {
      type: String,
      enum: { values: ROLES, message: 'Role must be admin, manager or viewer' },
      default: 'viewer',
      lowercase: true, // "VIEWER" is saved as "viewer"
      trim: true,
    },

    // Admins have no outlet (null = access to all outlets).
    // Managers must be assigned to one outlet, for example "OUT01".
    // Viewers do not need an outlet.
    outletId: {
      type: String,
      default: null,
      trim: true,
    },

    status: {
      type: String,
      enum: STATUSES,
      default: 'active',
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Rule from FOOD_ROLE_RULES.md: a manager must belong to an outlet.
userSchema.pre('validate', function () {
  if (this.role === 'manager' && !this.outletId) {
    this.invalidate('outletId', 'A manager must be assigned to an outlet');
  }
});

// Hash the password before saving (only when it is new or changed).
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare a plain password with the stored hash (used at login).
// The document must have been loaded with .select('+password').
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Never send the password hash in API responses.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

// Build (or reuse) the User model on a specific tenant connection.
function getUserModel(connection) {
  if (!connection) {
    throw new Error('getUserModel needs a tenant connection (req.tenantDb)');
  }
  // connection.models stops the model from being registered twice
  return connection.models.User || connection.model('User', userSchema);
}

module.exports = getUserModel;
module.exports.userSchema = userSchema;
module.exports.ROLES = ROLES;
