import * as stockService from '../services/stockService.js';

export const adjustStock = async (req, res, next) => {
  try {
    const { productId, storeId, quantity } = req.body;

    const stock = await stockService.adjustStock(productId, storeId, quantity);
    res.json(stock);
  } catch (err) {
    if (err.message === 'PRODUCT_NOT_FOUND') {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (err.message === 'STORE_NOT_FOUND') {
      return res.status(404).json({ error: 'Store not found' });
    }
    if (err.message === 'INSUFFICIENT_STOCK') {
      return res.status(400).json({ error: 'Adjustment rejected: stock cannot go below zero' });
    }
    next(err);
  }
};

export const transferStock = async (req, res, next) => {
  try {
    const { productId, sourceStoreId, destStoreId, quantity } = req.body;

    await stockService.transferStock(productId, sourceStoreId, destStoreId, quantity);
    res.json({ message: 'Stock transferred successfully' });
  } catch (err) {
    if (err.message === 'PRODUCT_NOT_FOUND') {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (err.message === 'SOURCE_STORE_NOT_FOUND') {
      return res.status(404).json({ error: 'Source store not found' });
    }
    if (err.message === 'DEST_STORE_NOT_FOUND') {
      return res.status(404).json({ error: 'Destination store not found' });
    }
    if (err.message === 'INSUFFICIENT_STOCK') {
      return res.status(400).json({ error: 'Transfer rejected: source store has insufficient stock' });
    }
    if (err.message === 'SAME_STORE_TRANSFER') {
      return res.status(400).json({ error: 'Transfer rejected: source and destination stores must be different' });
    }
    if (err.message === 'INVALID_QUANTITY') {
      return res.status(400).json({ error: 'Transfer rejected: transfer quantity must be a positive number' });
    }
    next(err);
  }
};

export const listStock = async (req, res, next) => {
  try {
    const { threshold } = req.query;
    const stocks = await stockService.listStock(threshold);
    res.json(stocks);
  } catch (err) {
    next(err);
  }
};
