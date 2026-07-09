import express from 'express';
import { body } from 'express-validator';
import * as productController from '../controllers/productController.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();


router.get('/', authenticate, productController.listProducts);


router.post(
  '/',
  authenticate,
  isAdmin,
  [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('sku').trim().notEmpty().withMessage('SKU is required')
  ],
  handleValidationErrors,
  productController.createProduct
);

export default router;
