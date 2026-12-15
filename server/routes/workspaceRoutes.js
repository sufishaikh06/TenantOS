// server/routes/workspaceRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const WorkspaceItemSchema = require('../models/WorkspaceItem'); // exports the schema

// helper: get the tenant-scoped model from req.tenantDb
const getItemModel = (req) =>
  req.tenantDb.models.WorkspaceItem ||
  req.tenantDb.model('WorkspaceItem', WorkspaceItemSchema);

// GET /api/workspace/items?type=restaurant
router.get('/items', auth, async (req, res) => {
  try {
    const Item = getItemModel(req);
    const filter = req.query.type ? { type: req.query.type } : {};
    const items = await Item.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/workspace/items
router.post('/items', auth, async (req, res) => {
  try {
    const Item = getItemModel(req);
    const item = await Item.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;