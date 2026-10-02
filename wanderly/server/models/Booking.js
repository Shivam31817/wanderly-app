const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
    startDate: { type: Date, required: true },
    nights: { type: Number, required: true, min: 1, max: 30 },
    travelers: { type: Number, required: true, min: 1, max: 20 },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    reference: { type: String, unique: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.pre('validate', function (next) {
  if (!this.reference) {
    this.reference = 'WDR-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
