const mongoose = require('mongoose');
const foodItemSchema = new mongoose.Schema({
   id: { type: String, required: true, unique: true, trim: true, index: true }, name: { type: String, required: true, trim: true },
   category: String, description: String, price: Number, orderVolume: Number, slaMinutes: Number, deliveryTime: Number, rating: Number, outletId: String, status: { type: String, default: 'Active' }, domain: { type: String, default: 'food', enum: ['food'] },
}, { timestamps: true, strict: false });
module.exports = (connection) => connection.models.FoodWorkspaceItem || connection.model('FoodWorkspaceItem', foodItemSchema);
