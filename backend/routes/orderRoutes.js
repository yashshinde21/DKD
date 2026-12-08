
import express from 'express';

import {placeOrder} from '../controllers/orderController.js';
import {authenticateToken} from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, placeOrder);

export default router;
