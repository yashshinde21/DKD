
import express from 'express';

import {
  getCart,
  addToCart,
  removeFromCart,
  updateCartItem,
  clearCart,
} from '../controllers/cartController.js';

import {authenticateToken} from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticateToken, getCart);

router.post('/add', authenticateToken, addToCart);

router.patch('/update', authenticateToken, updateCartItem);

router.delete('/:productId', authenticateToken, removeFromCart);

router.delete('/', authenticateToken, clearCart);

export default router;
