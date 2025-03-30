// models/EWasteItem.ts
import mongoose from 'mongoose';

const EWasteItemSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deviceType: {
    type: String,
    required: true,
    enum: ['smartphone', 'laptop', 'tablet', 'desktop', 'other', 'electrical-wire' ]
  },
  brand: {
    type: String,
    required: true
  },
  model: {
    type: String,
    required: true
  },
  condition: {
    type: String,
    enum: ['new', 'good', 'fair', 'poor'],
    required: true
  },
  estimatedPrice: {
    type: Number,
    required: true
  },
  weight: {
    type: Number,
    required: true
  },
  images: [String],
  status: {
    type: String,
    enum: ['pending', 'listed', 'sold', 'removed'],
    default: 'pending'
  },
  purchaseId: { // Add this field to reference the Purchase model
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Purchase'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  ratings: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    createdAt: { type: Date, default: Date.now }
  }],
  averageRating: { type: Number, default: 0 },
  totalRatings: { type: Number, default: 0 }
});

export default mongoose.models.EWasteItem || mongoose.model('EWasteItem', EWasteItemSchema);