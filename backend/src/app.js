import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import storeRoutes from './routes/stores.js';
import stockRoutes from './routes/stock.js';

const app = express();

app.use(cors());
app.use(express.json());


app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/stock', stockRoutes);


app.use((err, req, res, next) => {
  console.error(err.stack);

  
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({ error: 'Validation failed', details: messages });
  }

  
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }

  
  res.status(500).json({ error: 'An unexpected internal server error occurred' });
});

export default app;
