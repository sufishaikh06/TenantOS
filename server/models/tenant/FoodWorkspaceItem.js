const mongoose = require('mongoose');
const foodItemSchema = new mongoose.Schema({
  id: { type: String, trim: true, index: true }, name: { type: String, required: true, trim: true },
  category: String, description: String, price: Number, status: { type: String, default: 'Active' }, domain: { type: String, default: 'food' },
}, { timestamps: true, strict: false });
module.exports = (connection) => connection.models.FoodWorkspaceItem || connection.model('FoodWorkspaceItem', foodItemSchema);
