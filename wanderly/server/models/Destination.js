const mongoose = require('mongoose');

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, required: true },
    region: { type: String, default: '' },
    category: {
      type: String,
      required: true,
      enum: ['beach', 'mountain', 'city', 'heritage', 'adventure', 'wildlife', 'wellness'],
    },
    tagline: { type: String, default: '' },
    description: { type: String, required: true },
    highlights: [String],
    tags: [{ type: String, lowercase: true }],
    bestSeason: { type: String, default: 'All year' },
    pricePerDay: { type: Number, required: true, min: 0 }, // per person, INR
    suggestedDays: { type: Number, default: 4 },
    image: { type: String, default: '' },
    lat: Number,
    lng: Number,
    featured: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', country: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Destination', destinationSchema);
