// server/models/tenant/index.js
// One entry point for all tenant-bound models.
//
// Usage inside any route handler:
//   const { getModels } = require('../models/tenant');
//   const { User, WorkspaceItem } = getModels(req.tenantDb);
const getUserModel = require('./User');
const getWorkspaceItemModel = require('./WorkspaceItem');

function getModels(conn) {
  if (!conn) {
    throw new Error('getModels: tenant DB connection (req.tenantDb) is missing');
  }
  return {
    User: getUserModel(conn),
    WorkspaceItem: getWorkspaceItemModel(conn),
  };
}

module.exports = { getModels, getUserModel, getWorkspaceItemModel };