import Store from '../models/Store.js';

export const createStore = async (req, res, next) => {
  try {
    const { name } = req.body;

    const store = await Store.create({ name });
    res.status(201).json(store);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'A store with this name already exists' });
    }
    next(err);
  }
};

export const listStores = async (req, res, next) => {
  try {
    const stores = await Store.find().sort({ name: 1 });
    res.json(stores);
  } catch (err) {
    next(err);
  }
};
