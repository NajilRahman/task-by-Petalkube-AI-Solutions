import express from 'express';
import { body, query } from 'express-validator';
import * as stockController from '../controllers/stockController.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();


router.get(
  '/',
  authenticate,
  [
    query('threshold').optional().isInt({ min: 0 }).withMessage('Threshold must be a non-negative integer')
  ],
  handleValidationErrors,
  stockController.listStock
);


router.post(
  '/adjust',
  authenticate,
  isAdmin,
  [
    body('productId').isMongoId().withMessage('Valid Product ID is required'),
    body('storeId').isMongoId().withMessage('Valid Store ID is required'),
    body('quantity').isInt().withMessage('Quantity must be an integer')
  ],
  handleValidationErrors,
  stockController.adjustStock
);


router.post(
  '/transfer',
  authenticate,
  isAdmin,
  [
    body('productId').isMongoId().withMessage('Valid Product ID is required'),
    body('sourceStoreId').isMongoId().withMessage('Valid Source Store ID is required'),
    body('destStoreId').isMongoId().withMessage('Valid Destination Store ID is required'),
    body('quantity').isInt({ gt: 0 }).withMessage('Transfer quantity must be a positive integer')
  ],
  handleValidationErrors,
  stockController.transferStock
);

export default router;
