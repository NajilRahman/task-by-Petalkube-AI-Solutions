import mongoose from 'mongoose';

const stockSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'Stock quantity cannot be negative']
  }
}, {
  timestamps: true
});

// Ensure a product can only have one stock entry per store
stockSchema.index({ product: 1, store: 1 }, { unique: true });

export default mongoose.model('Stock', stockSchema);
