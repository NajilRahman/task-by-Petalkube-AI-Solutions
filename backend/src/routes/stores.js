import express from 'express';
import { body } from 'express-validator';
import * as storeController from '../controllers/storeController.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();


router.get('/', authenticate, storeController.listStores);


router.post(
  '/',
  authenticate,
  isAdmin,
  [
    body('name').trim().notEmpty().withMessage('Store name is required')
  ],
  handleValidationErrors,
  storeController.createStore
);

export default router;
