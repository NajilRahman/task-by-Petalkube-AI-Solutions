import Product from '../models/Product.js';

export const createProduct = async (req, res, next) => {
  try {
    const { name, sku } = req.body;

    const product = await Product.create({ name, sku });
    res.status(201).json(product);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'A product with this SKU already exists' });
    }
    next(err);
  }
};

export const listProducts = async (req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    next(err);
  }
};
