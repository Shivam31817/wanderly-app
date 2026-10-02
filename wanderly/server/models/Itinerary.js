const mongoose = require('mongoose');

const itinerarySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
    title: String,
    summary: String,
    params: { days: Number, travelers: Number, style: String, interests: String },
    days: [
      {
        day: Number,
        title: String,
        activities: [{ time: String, text: String }],
      },
    ],
    tips: [String],
    budget: {
      total: Number,
      perPerson: Number,
      breakdown: { stay: Number, food: Number, transport: Number, activities: Number },
    },
    source: { type: String, enum: ['llm', 'local'], default: 'local' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Itinerary', itinerarySchema);
