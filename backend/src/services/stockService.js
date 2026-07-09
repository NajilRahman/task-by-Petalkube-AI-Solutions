import mongoose from 'mongoose';
import Stock from '../models/Stock.js';
import Product from '../models/Product.js';
import Store from '../models/Store.js';

const adjustStock = async (productId, storeId, amount) => {
  const [productExists, storeExists] = await Promise.all([
    Product.exists({ _id: productId }),
    Store.exists({ _id: storeId })
  ]);

  if (!productExists) throw new Error('PRODUCT_NOT_FOUND');
  if (!storeExists) throw new Error('STORE_NOT_FOUND');

  // check stock not drop below 0
  if (amount < 0) {
    const decrAmount = Math.abs(amount);
    const updated = await Stock.findOneAndUpdate(
      { product: productId, store: storeId, quantity: { $gte: decrAmount } },
      { $inc: { quantity: amount } },
      { new: true }
    );
    if (!updated) {
      throw new Error('INSUFFICIENT_STOCK');
    }
    return updated;
  }

  // upsert if stock entry not exist
  return await Stock.findOneAndUpdate(
    { product: productId, store: storeId },
    { $inc: { quantity: amount } },
    { new: true, upsert: true }
  );
};

const transferStock = async (productId, sourceStoreId, destStoreId, quantity) => {
  if (sourceStoreId === destStoreId) {
    throw new Error('SAME_STORE_TRANSFER');
  }
  if (quantity <= 0) {
    throw new Error('INVALID_QUANTITY');
  }

  const [productExists, srcExists, destExists] = await Promise.all([
    Product.exists({ _id: productId }),
    Store.exists({ _id: sourceStoreId }),
    Store.exists({ _id: destStoreId })
  ]);

  if (!productExists) throw new Error('PRODUCT_NOT_FOUND');
  if (!srcExists) throw new Error('SOURCE_STORE_NOT_FOUND');
  if (!destExists) throw new Error('DEST_STORE_NOT_FOUND');

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    // deduct from source, query prevents negative
    const sourceStock = await Stock.findOneAndUpdate(
      { product: productId, store: sourceStoreId, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { session, new: true }
    );

    if (!sourceStock) {
      throw new Error('INSUFFICIENT_STOCK');
    }

    // add to dest, upsert if first time
    await Stock.findOneAndUpdate(
      { product: productId, store: destStoreId },
      { $inc: { quantity: quantity } },
      { session, upsert: true, new: true }
    );

    await session.commitTransaction();
    session.endSession();
    return { success: true };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    // replica error fallback to manual update
    if (error.code === 20 || error.message.includes('transaction') || error.message.includes('Replica Set')) {
      return await executeFallbackTransfer(productId, sourceStoreId, destStoreId, quantity);
    }
    throw error;
  }
};

const executeFallbackTransfer = async (productId, sourceStoreId, destStoreId, quantity) => {
  // deduct source stock
  const sourceStock = await Stock.findOneAndUpdate(
    { product: productId, store: sourceStoreId, quantity: { $gte: quantity } },
    { $inc: { quantity: -quantity } },
    { new: true }
  );

  if (!sourceStock) {
    throw new Error('INSUFFICIENT_STOCK');
  }

  try {
    await Stock.findOneAndUpdate(
      { product: productId, store: destStoreId },
      { $inc: { quantity: quantity } },
      { upsert: true, new: true }
    );
  } catch (error) {
    // if dest fail revert source decrement
    await Stock.findOneAndUpdate(
      { product: productId, store: sourceStoreId },
      { $inc: { quantity: quantity } }
    );
    throw error;
  }

  return { success: true };
};

const listStock = async (threshold) => {
  const query = {};
  if (threshold !== undefined && threshold !== '') {
    const limit = Number(threshold);
    if (!isNaN(limit)) {
      query.quantity = { $lte: limit };
    }
  }

  return Stock.find(query)
    .populate('product')
    .populate('store')
    .sort({ updatedAt: -1 });
};

export {
  adjustStock,
  transferStock,
  listStock
};
