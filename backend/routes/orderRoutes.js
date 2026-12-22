import express from 'express';

import {
  placeOrder,
  getMyOrders,
  cancelOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
} from '../controllers/orderController.js';

import {authenticateToken} from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, placeOrder);
router.get('/my', authenticateToken, getMyOrders);
router.patch('/:orderId/cancel', authenticateToken, cancelOrder);

// Razorpay routes
router.post('/razorpay/create', authenticateToken, createRazorpayOrder);
router.post('/razorpay/verify', authenticateToken, verifyRazorpayPayment);

export default router;