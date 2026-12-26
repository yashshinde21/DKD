
import express from 'express';

import {
  submitFeedback,
  getProductFeedback,
} from '../controllers/feedbackController.js';

import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// CUSTOMER: SUBMIT FEEDBACK
router.post('/', authenticateToken, submitFeedback);

// PUBLIC: GET PRODUCT REVIEWS
router.get('/product/:productId', getProductFeedback);

export default router;
