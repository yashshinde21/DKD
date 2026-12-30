
import { db } from '../config/firebaseAdmin.js';
import { FieldValue } from 'firebase-admin/firestore';

// Minimum bulk quantity per fruit
const MIN_BULK_QUANTITY = 10;

// Validate fruit requirements
const validateFruitRequirements = fruits => {
  if (typeof fruits !== 'string' || !fruits.trim()) {
    return {
      valid: false,
      message: 'Please enter fruit names and quantities.',
    };
  }

  const lines = fruits
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const match = line.match(
      /^(.+?)\s*[-:]\s*(\d+(?:\.\d+)?)\s*kg$/i,
    );

    if (!match) {
      return {
        valid: false,
        message: `Invalid format: "${line}". Example: Apple - 10 kg`,
      };
    }

    const fruitName = match[1].trim();
    const quantity = Number(match[2]);

    if (!fruitName || !Number.isFinite(quantity) || quantity <= 0) {
      return {
        valid: false,
        message: `Invalid fruit quantity: "${line}".`,
      };
    }

    if (quantity < MIN_BULK_QUANTITY) {
      return {
        valid: false,
        message: `${fruitName} requires a minimum of ${MIN_BULK_QUANTITY} kg.`,
      };
    }
  }

  return {
    valid: true,
    message: '',
  };
};

// CUSTOMER: SUBMIT BULK ENQUIRY
export const submitBulkEnquiry = async (req, res) => {
  try {
    const email = String(req.user?.email || '')
      .trim()
      .toLowerCase();

    const {
      name,
      phone,
      customerType,
      businessName,
      businessType,
      fruits,
      deliveryAddress,
      addressType,
      pincode,
    } = req.body;

    if (!email) {
      return res.status(401).json({
        success: false,
        message: 'Customer authentication required.',
      });
    }

    if (
      !name?.trim() ||
      !phone?.trim() ||
      !customerType ||
      !deliveryAddress?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required customer and delivery details.',
      });
    }

    if (!['Personal', 'Business'].includes(customerType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer type.',
      });
    }

    if (
      customerType === 'Business' &&
      (!businessName?.trim() || !businessType?.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Business name and type are required.',
      });
    }

    const validation = validateFruitRequirements(fruits);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const enquiryRef = db.collection('bulkEnquiries').doc();

    const enquiryData = {
      enquiryId: enquiryRef.id,

      customerEmail: email,
      customerName: String(name).trim(),
      phone: String(phone).trim(),

      customerType,
      businessName:
        customerType === 'Business'
          ? String(businessName).trim()
          : '',
      businessType:
        customerType === 'Business'
          ? String(businessType).trim()
          : '',

      fruits: String(fruits).trim(),

      deliveryAddress: String(deliveryAddress).trim(),
      addressType: String(addressType || ''),
      pincode: String(pincode || ''),

      status: 'submitted',

      quotation: null,
      customerAccepted: false,
      acceptedAt: null,

      orderId: null,
      adminNote: '',

      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await enquiryRef.set(enquiryData);

    return res.status(201).json({
      success: true,
      message: 'Bulk enquiry submitted successfully.',
      enquiryId: enquiryRef.id,
      status: 'submitted',
    });
  } catch (error) {
    console.error('SUBMIT BULK ENQUIRY ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to submit bulk enquiry.',
    });
  }
};

// CUSTOMER: GET OWN BULK ENQUIRIES
export const getCustomerBulkEnquiries = async (req, res) => {
  try {
    const email = String(req.user?.email || '')
      .trim()
      .toLowerCase();

    const snapshot = await db
      .collection('bulkEnquiries')
      .where('customerEmail', '==', email)
      .get();

const enquiries = snapshot.docs
  .map(doc => ({
    id: doc.id,
    ...doc.data(),
  }))
  .filter(enquiry => enquiry.status !== 'confirmed')
  .sort((a, b) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;
    return dateB - dateA;
  });

    return res.status(200).json({
      success: true,
      totalEnquiries: enquiries.length,
      enquiries,
    });
  } catch (error) {
    console.error('GET CUSTOMER BULK ENQUIRIES ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve bulk enquiries.',
    });
  }
};

// CUSTOMER: ACCEPT QUOTATION
export const acceptBulkQuotation = async (req, res) => {
  try {
    const email = String(req.user?.email || '')
      .trim()
      .toLowerCase();

    const { enquiryId } = req.params;

    const enquiryRef = db
      .collection('bulkEnquiries')
      .doc(enquiryId);

    const result = await db.runTransaction(async transaction => {
      const doc = await transaction.get(enquiryRef);

      if (!doc.exists) {
        return {
          status: 404,
          message: 'Bulk enquiry not found.',
        };
      }

      const enquiry = doc.data();

      if (enquiry.customerEmail !== email) {
        return {
          status: 403,
          message: 'You are not authorized to accept this quotation.',
        };
      }

      if (enquiry.status !== 'quotation_sent') {
        return {
          status: 400,
          message: 'No quotation is currently awaiting acceptance.',
        };
      }

      if (!enquiry.quotation) {
        return {
          status: 400,
          message: 'Quotation details are missing.',
        };
      }

      transaction.update(enquiryRef, {
        status: 'confirmed',
        customerAccepted: true,
        acceptedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        status: 200,
        message: 'Quotation accepted successfully. DKD will process your order.',
      };
    });

    return res.status(result.status).json({
      success: result.status === 200,
      message: result.message,
    });
  } catch (error) {
    console.error('ACCEPT BULK QUOTATION ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to accept quotation.',
    });
  }
};

// CUSTOMER: GET ACCEPTED QUOTATION HISTORY
export const getCustomerQuotationHistory = async (req, res) => {
  try {
    const email = String(req.user?.email || '')
      .trim()
      .toLowerCase();

    const snapshot = await db
      .collection('bulkEnquiries')
      .where('customerEmail', '==', email)
      .get();

    const quotations = snapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter(enquiry => enquiry.status === 'confirmed')
      .sort((a, b) => {
        const dateA = a.acceptedAt?.toMillis?.() || 0;
        const dateB = b.acceptedAt?.toMillis?.() || 0;
        return dateB - dateA;
      });

    return res.status(200).json({
      success: true,
      totalQuotations: quotations.length,
      quotations,
    });
  } catch (error) {
    console.error('GET QUOTATION HISTORY ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve quotation history.',
    });
  }
};