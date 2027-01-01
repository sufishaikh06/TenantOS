const mongoose = require('mongoose');

const educationItemSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, unique: true, index: true },
  itemType: { type: String, enum: ['batch', 'faculty'], required: true, index: true },
  name: { type: String, required: true, trim: true },
  examCategory: String, leadFaculty: String, schedule: String,
  enrolled: { type: Number, min: 0, default: 0 }, capacity: { type: Number, min: 1, default: 1 },
  subject: String, email: String, assignedHours: { type: Number, min: 0, default: 0 },
  maxHours: { type: Number, min: 1, default: 1 }, rating: Number, activeBatches: { type: Number, min: 0, default: 0 },
  status: { type: String, default: 'Upcoming' }, domain: { type: String, default: 'education' },
}, { timestamps: true, strict: true });

module.exports = (connection) => connection.models.EducationItem || connection.model('EducationItem', educationItemSchema);
