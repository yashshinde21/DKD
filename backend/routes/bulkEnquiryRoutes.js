
import express from 'express';

import {
  submitBulkEnquiry,
  getCustomerBulkEnquiries,
  acceptBulkQuotation,
  getCustomerQuotationHistory,
} from '../controllers/bulkEnquiryController.js';

import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// CUSTOMER: SUBMIT BULK ENQUIRY
router.post('/', authenticateToken, submitBulkEnquiry);

// CUSTOMER: GET OWN ENQUIRIES
router.get('/my-enquiries', authenticateToken, getCustomerBulkEnquiries);

// CUSTOMER: ACCEPT QUOTATION
router.patch('/:enquiryId/accept', authenticateToken, acceptBulkQuotation);
// CUSTOMER: GET ACCEPTED QUOTATION HISTORY
router.get(
  '/quotation-history',
  authenticateToken,
  getCustomerQuotationHistory,
);


export default router;
