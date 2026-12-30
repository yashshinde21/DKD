import express from 'express';

import {
  placeOrder,
  placeBulkCODOrder,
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

router.post('/bulk/cod', authenticateToken, placeBulkCODOrder);

// Razorpay routes
router.post('/razorpay/create', authenticateToken, createRazorpayOrder);
router.post('/razorpay/verify', authenticateToken, verifyRazorpayPayment);

export default router;