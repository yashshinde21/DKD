import express from 'express';
import {
  placeOrder,
  getMyOrders,
} from '../controllers/orderController.js';
import {authenticateToken} from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, placeOrder);
router.get('/my', authenticateToken, getMyOrders);

export default router;