// models/Purchase.ts
import mongoose, { Schema } from 'mongoose';

const PurchaseSchema = new Schema({
  itemId: {
    type: Schema.Types.ObjectId,
    ref: 'EWasteItem',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  totalPrice: {
    type: Number,
    required: true
  },
  customerInfo: {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: true
    },
    address: {
      type: String,
      required: true
    }
  },
  paymentInfo: {
    paymentId: {
      type: String,
      required: true
    },
    orderId: {
      type: String,
      required: true
    },
    method: {
      type: String,
      default: 'stripe'
    }
  },
  status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'],
    default: 'PENDING'
  },
  deliveryAddress: {
    type: String,
    required: true
  },
  googleMapsLink: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Purchase = mongoose.models.Purchase || mongoose.model('Purchase', PurchaseSchema);

export default Purchase;