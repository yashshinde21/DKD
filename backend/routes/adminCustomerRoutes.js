
import express from 'express';
import { getAllCustomers } from '../controllers/customerController.js';
import { authenticateAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/', authenticateAdmin, getAllCustomers);

export default router;
