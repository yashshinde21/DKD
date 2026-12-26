
import express from 'express';

import {
  getAllBulkEnquiries,
  updateBulkEnquiryStatus,
  sendBulkQuotation,
} from '../controllers/adminBulkEnquiryController.js';

import { authenticateAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

// ADMIN: GET ALL ENQUIRIES
router.get('/', authenticateAdmin, getAllBulkEnquiries);

// ADMIN: UPDATE STATUS
router.patch('/:enquiryId/status', authenticateAdmin, updateBulkEnquiryStatus);

// ADMIN: SEND QUOTATION
router.post('/:enquiryId/quotation', authenticateAdmin, sendBulkQuotation);

export default router;
