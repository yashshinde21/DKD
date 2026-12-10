
import express from 'express';

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';

import {authenticateToken} from '../middleware/authMiddleware.js';

const router = express.Router();

// All wishlist routes require customer authentication
router.use(authenticateToken);

// Get customer's wishlist
router.get('/', getWishlist);

// Add fruit to wishlist
router.post('/add', addToWishlist);

// Remove fruit from wishlist
router.delete('/:productId', removeFromWishlist);

export default router;
