import express from 'express';
import { getAllOrders } from '../controllers/orderController.js';
import { authenticateAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/', authenticateAdmin, getAllOrders);

export default router;