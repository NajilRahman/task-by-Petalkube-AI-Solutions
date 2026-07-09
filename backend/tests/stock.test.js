import request from 'supertest';
import app from '../src/app.js';
import Product from '../src/models/Product.js';
import Store from '../src/models/Store.js';
import Stock from '../src/models/Stock.js';

describe('Stock Management API Tests', () => {
  let adminToken;
  let shopperToken;
  let testProduct;
  let storeA;
  let storeB;

  beforeEach(async () => {
    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({ username: 'adminuser', password: 'password123', role: 'admin' });
    adminToken = adminRes.body.token;

    const shopperRes = await request(app)
      .post('/api/auth/register')
      .send({ username: 'shopperuser', password: 'password123', role: 'shopper' });
    shopperToken = shopperRes.body.token;

    testProduct = await Product.create({ name: 'Wireless Mouse', sku: 'MS-WRLS-01' });
    storeA = await Store.create({ name: 'New York Store' });
    storeB = await Store.create({ name: 'Chicago Store' });
  });

  describe('Concurrency & Stock Bounds (Never-Negative)', () => {
    it('should prevent concurrent adjustments from driving stock below zero', async () => {
      await Stock.create({ product: testProduct._id, store: storeA._id, quantity: 5 });

      // Fire 10 concurrent requests to decrement by 1
      const requests = Array.from({ length: 10 }).map(() =>
        request(app)
          .post('/api/stock/adjust')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            productId: testProduct._id.toString(),
            storeId: storeA._id.toString(),
            quantity: -1
          })
      );

      const responses = await Promise.all(requests);

      const succeeded = responses.filter(res => res.status === 200);
      const failed = responses.filter(res => res.status === 400);

      expect(succeeded.length).toBe(5);
      expect(failed.length).toBe(5);

      const finalStock = await Stock.findOne({ product: testProduct._id, store: storeA._id });
      expect(finalStock.quantity).toBe(0);
    });
  });

  describe('Stock Transfers', () => {
    it('should complete a correct end-to-end transfer atomically', async () => {
      await Stock.create({ product: testProduct._id, store: storeA._id, quantity: 10 });
      await Stock.create({ product: testProduct._id, store: storeB._id, quantity: 2 });

      const res = await request(app)
        .post('/api/stock/transfer')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          productId: testProduct._id.toString(),
          sourceStoreId: storeA._id.toString(),
          destStoreId: storeB._id.toString(),
          quantity: 4
        });

      expect(res.status).toBe(200);

      const stockA = await Stock.findOne({ product: testProduct._id, store: storeA._id });
      const stockB = await Stock.findOne({ product: testProduct._id, store: storeB._id });

      expect(stockA.quantity).toBe(6);
      expect(stockB.quantity).toBe(6);
    });

    it('should reject a transfer that exceeds available stock and rollback changes', async () => {
      await Stock.create({ product: testProduct._id, store: storeA._id, quantity: 3 });

      const res = await request(app)
        .post('/api/stock/transfer')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          productId: testProduct._id.toString(),
          sourceStoreId: storeA._id.toString(),
          destStoreId: storeB._id.toString(),
          quantity: 5
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('insufficient stock');

      const stockA = await Stock.findOne({ product: testProduct._id, store: storeA._id });
      const stockB = await Stock.findOne({ product: testProduct._id, store: storeB._id });

      expect(stockA.quantity).toBe(3);
      expect(!stockB || stockB.quantity === 0).toBe(true);
    });

    it('should reject transfer when user is not an admin', async () => {
      const res = await request(app)
        .post('/api/stock/transfer')
        .set('Authorization', `Bearer ${shopperToken}`)
        .send({
          productId: testProduct._id.toString(),
          sourceStoreId: storeA._id.toString(),
          destStoreId: storeB._id.toString(),
          quantity: 1
        });

      expect(res.status).toBe(403);
    });
  });

  describe('Stock Listing and Filtering', () => {
    it('should list stock records and respect the low-stock threshold filter', async () => {
      await Stock.create({ product: testProduct._id, store: storeA._id, quantity: 12 });
      await Stock.create({ product: testProduct._id, store: storeB._id, quantity: 3 });

      const resAll = await request(app)
        .get('/api/stock')
        .set('Authorization', `Bearer ${shopperToken}`);
      expect(resAll.status).toBe(200);
      expect(resAll.body.length).toBe(2);

      const resFiltered = await request(app)
        .get('/api/stock?threshold=5')
        .set('Authorization', `Bearer ${shopperToken}`);
      
      expect(resFiltered.status).toBe(200);
      expect(resFiltered.body.length).toBe(1);
      expect(resFiltered.body[0].store._id).toBe(storeB._id.toString());
      expect(resFiltered.body[0].quantity).toBe(3);
    });
  });
});
