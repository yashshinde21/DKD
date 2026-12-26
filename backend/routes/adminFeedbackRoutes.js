
import express from 'express';

import {
  getAdminFeedback,
} from '../controllers/adminFeedbackController.js';

import { authenticateAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

// ADMIN: GET ALL FEEDBACK
router.get('/', authenticateAdmin, getAdminFeedback);

export default router;
