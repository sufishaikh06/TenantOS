// server/models/tenant/WorkspaceItem.js
// Tenant-scoped model for domain records (menu items, orders, inventory, etc.).
//
// Like User.js, this exports a function that builds the model on a specific
// tenant database connection (req.tenantDb), so every company's records live
// in its own isolated database.
//
// Usage (later, in workspaceRoutes.js and controllers):
//   const getWorkspaceItemModel = require('../models/tenant/WorkspaceItem');
//   const WorkspaceItem = getWorkspaceItemModel(req.tenantDb);
//   const menu = await WorkspaceItem.find({ domain: 'food', type: 'menuItem' });
//
// One generic collection is used for all three domains. Common fields are
// top-level. Anything specific to one kind of record goes inside `data`.

const mongoose = require('mongoose');

const DOMAINS = ['food', 'cosmetics', 'education'];

// Allowed record types per domain. A domain that is not listed here can use
// any type, so teammates can add their own lists when they are ready.
const TYPES_BY_DOMAIN = {
  food: ['menuItem', 'order', 'inventoryItem', 'supplier'],
};

const STATUSES = [
  'active',
  'inactive',
  // inventory
  'ok',
  'low',
  'out',
  // orders
  'new',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

const workspaceItemSchema = new mongoose.Schema(
  {
    domain: {
      type: String,
      required: [true, 'Domain is required'],
      enum: {
        values: DOMAINS,
        message: 'Domain must be food, cosmetics or education',
      },
      index: true,
    },

    // What kind of record this is, for example "menuItem" or "order".
    type: {
      type: String,
      required: [true, 'Type is required'],
      trim: true,
      index: true,
    },

    id: { type: String, required: true, trim: true },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [120, 'Name cannot be longer than 120 characters'],
    },

    category: {
      type: String,
      trim: true,
      default: '',
    },

    // Money value: the price of a menu item, or the total of an order.
    amount: {
      type: Number,
      min: [0, 'Amount cannot be negative'],
      default: 0,
    },

    // Stock fields (used mainly by inventory items).
    quantity: {
      type: Number,
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    unit: {
      type: String,
      trim: true,
      default: '',
    },
    minLevel: {
      type: Number,
      min: [0, 'Minimum level cannot be negative'],
      default: 0,
    },

    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Invalid status',
      },
      default: 'active',
    },

    // Which outlet or branch the record belongs to. null = whole company.
    outletId: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },

    // Flexible extra fields for each type, for example:
    //   menuItem:      { isVeg: true, isAvailable: true }
    //   order:         { type: 'delivery', items: [...], deliveryMinutes: 28 }
    //   inventoryItem: { supplierId: 'S001' }
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // The user who created the record. Needs the User model registered on the
    // same connection (call getUserModel(req.tenantDb) first) to use populate().
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// A type must belong to its domain (only checked for domains with a list).
workspaceItemSchema.pre('validate', function () {
  const allowed = TYPES_BY_DOMAIN[this.domain];
  if (allowed && this.type && !allowed.includes(this.type)) {
    this.invalidate(
      'type',
      `Type "${this.type}" is not valid for the ${this.domain} domain`
    );
  }

  // Inventory items get their stock status automatically.
  if (this.type === 'inventoryItem') {
    if (this.quantity === 0) this.status = 'out';
    else if (this.quantity < this.minLevel) this.status = 'low';
    else this.status = 'ok';
  }
});

// Fast lookups for the usual list screens.
workspaceItemSchema.index({ id: 1 }, { unique: true });
workspaceItemSchema.index({ domain: 1, type: 1, outletId: 1 });

// Build (or reuse) the WorkspaceItem model on a specific tenant connection.
function getWorkspaceItemModel(connection) {
  if (!connection) {
    throw new Error(
      'getWorkspaceItemModel needs a tenant connection (req.tenantDb)'
    );
  }
  return (
    connection.models.WorkspaceItem ||
    connection.model('WorkspaceItem', workspaceItemSchema)
  );
}

module.exports = getWorkspaceItemModel;
module.exports.workspaceItemSchema = workspaceItemSchema;
module.exports.DOMAINS = DOMAINS;
module.exports.TYPES_BY_DOMAIN = TYPES_BY_DOMAIN;
