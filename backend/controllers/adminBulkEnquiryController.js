
import { db } from '../config/firebaseAdmin.js';
import { FieldValue } from 'firebase-admin/firestore';


 // ADMIN: GET ACTIVE BULK ENQUIRIES
export const getAllBulkEnquiries = async (req, res) => {
  try {
    const snapshot = await db
      .collection('bulkEnquiries')
      .get();

    const enquiries = snapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter(enquiry =>
        !['confirmed', 'rejected', 'cancelled'].includes(
          enquiry.status,
        ),
      )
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
    console.error('ADMIN GET BULK ENQUIRIES ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve bulk enquiries.',
    });
  }
};


 // ADMIN: GET BULK ENQUIRY HISTORY
export const getBulkEnquiryHistory = async (req, res) => {
  try {
    const snapshot = await db
      .collection('bulkEnquiries')
      .get();

    const enquiries = snapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter(enquiry =>
        ['confirmed', 'rejected', 'cancelled'].includes(
          enquiry.status,
        ),
      )
      .sort((a, b) => {
        const dateA = a.updatedAt?.toMillis?.() || 0;
        const dateB = b.updatedAt?.toMillis?.() || 0;
        return dateB - dateA;
      });

    return res.status(200).json({
      success: true,
      totalEnquiries: enquiries.length,
      enquiries,
    });
  } catch (error) {
    console.error('ADMIN GET BULK ENQUIRY HISTORY ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve bulk enquiry history.',
    });
  }
};


// ADMIN: UPDATE ENQUIRY STATUS
export const updateBulkEnquiryStatus = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { status, adminNote } = req.body;

    const allowedStatuses = [
      'under_review',
      'rejected',
      'cancelled',
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid enquiry status.',
      });
    }

    const enquiryRef = db
      .collection('bulkEnquiries')
      .doc(enquiryId);

    const doc = await enquiryRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Bulk enquiry not found.',
      });
    }

    const enquiry = doc.data();

    if (status === 'under_review' && enquiry.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Only submitted enquiries can be moved to review.',
      });
    }

    if (
      ['rejected', 'cancelled'].includes(status) &&
      !['submitted', 'under_review'].includes(enquiry.status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'This enquiry cannot be rejected or cancelled at this stage.',
      });
    }

    await enquiryRef.update({
      status,
      adminNote: String(adminNote || '').trim(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      message: `Bulk enquiry updated to ${status}.`,
      status,
    });
  } catch (error) {
    console.error('ADMIN UPDATE BULK ENQUIRY ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to update bulk enquiry.',
    });
  }
};

// ADMIN: SEND QUOTATION TO CUSTOMER
export const sendBulkQuotation = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { items, adminNote, deliveryCharge = 0 } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Quotation must contain fruit items.',
      });
    }

    const quotationItems = [];

    for (const item of items) {
      const fruitName = String(item.fruitName || '').trim();
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !fruitName ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid fruit name, quantity or price.',
        });
      }

      const itemTotal = Number((quantity * unitPrice).toFixed(2));

      quotationItems.push({
        fruitName,
        quantity,
        unit: item.unit || 'kg',
        unitPrice,
        itemTotal,
      });
    }

    const validDeliveryCharge = Number(deliveryCharge);

    if (
      !Number.isFinite(validDeliveryCharge) ||
      validDeliveryCharge < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery charge.',
      });
    }

    const subtotal = Number(
      quotationItems
        .reduce((sum, item) => sum + item.itemTotal, 0)
        .toFixed(2),
    );

    const grandTotal = Number(
      (subtotal + validDeliveryCharge).toFixed(2),
    );

    const quotation = {
      items: quotationItems,
      subtotal,
      deliveryCharge: validDeliveryCharge,
      grandTotal,
      adminNote: String(adminNote || '').trim(),
      sentAt: new Date().toISOString(),
    };

    const enquiryRef = db
      .collection('bulkEnquiries')
      .doc(enquiryId);

    const doc = await enquiryRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Bulk enquiry not found.',
      });
    }

    if (doc.data().status !== 'under_review') {
      return res.status(400).json({
        success: false,
        message: 'Only enquiries under review can receive a quotation.',
      });
    }

    await enquiryRef.update({
      status: 'quotation_sent',
      quotation,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      message: 'Quotation sent successfully.',
      quotation,
      status: 'quotation_sent',
    });
  } catch (error) {
    console.error('ADMIN SEND BULK QUOTATION ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to send quotation.',
    });
  }
};
