import express from 'express';
import {
  getAllOrders,
  updateOrderStatus
} from '../controllers/orderController.js';
import { authenticateAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/', authenticateAdmin, getAllOrders);

router.patch('/:orderId/status', authenticateAdmin, updateOrderStatus);

export default router;