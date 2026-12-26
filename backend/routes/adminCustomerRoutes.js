import express from 'express';

import {
  getAllCustomers,
  getCustomerDetails,
} from '../controllers/customerController.js';

import { authenticateAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

// GET ALL CUSTOMERS
router.get('/', authenticateAdmin, getAllCustomers);

// GET CUSTOMER DETAILS BY EMAIL
router.get('/:email', authenticateAdmin, getCustomerDetails);

export default router;