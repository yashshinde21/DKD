
import { db } from '../config/firebaseAdmin.js';
import { FieldValue } from 'firebase-admin/firestore';
import crypto from 'crypto';

// CUSTOMER: SUBMIT FEEDBACK
export const submitFeedback = async (req, res) => {
  try {
    const email = req.user.email?.trim().toLowerCase();

    const { productId, orderId, rating, comment } = req.body;

    if (!email) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    // VALIDATE PRODUCT
    if (typeof productId !== 'string' || !productId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required.',
      });
    }

    const cleanProductId = productId.trim();

    // VALIDATE ORDER
    if (typeof orderId !== 'string' || !orderId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required.',
      });
    }

    const cleanOrderId = orderId.trim();

    // VALIDATE RATING
    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5.',
      });
    }

    // VALIDATE COMMENT
    if (typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please write a feedback comment.',
      });
    }

    const cleanComment = comment.trim();

    if (cleanComment.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Feedback cannot exceed 1000 characters.',
      });
    }

    // CHECK CUSTOMER PROFILE
    const customerDoc = await db
      .collection('customers')
      .doc(email)
      .get();

    if (!customerDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found.',
      });
    }

    const customerData = customerDoc.data();
    const profile = customerData.profile || customerData;

    // CHECK ORDER
    const orderDoc = await db
      .collection('orders')
      .doc(cleanOrderId)
      .get();

    if (!orderDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    const order = orderDoc.data();

    // CHECK ORDER OWNER
    const orderEmail = String(order.customerEmail || '')
      .trim()
      .toLowerCase();

    if (orderEmail !== email) {
      return res.status(403).json({
        success: false,
        message: 'You cannot review another customer’s order.',
      });
    }

    // CHECK DELIVERY STATUS
    if (String(order.orderStatus || '').toLowerCase() !== 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Feedback is available after order delivery.',
      });
    }

    // CHECK PRODUCT EXISTS
    const productDoc = await db
      .collection('fruits')
      .doc(cleanProductId)
      .get();

    if (!productDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const product = productDoc.data();

    // CHECK PRODUCT WAS PURCHASED
    const items = Array.isArray(order.items) ? order.items : [];

    const purchasedProduct = items.some(item =>
      String(item.productId || '') === cleanProductId
    );

    if (!purchasedProduct) {
      return res.status(400).json({
        success: false,
        message: 'This product is not included in your order.',
      });
    }

    // CREATE UNIQUE FEEDBACK ID
    const feedbackId = crypto
      .createHash('sha256')
      .update(`${email}_${cleanOrderId}_${cleanProductId}`)
      .digest('hex');

    const feedbackRef = db
      .collection('feedback')
      .doc(feedbackId);

    const feedback = {
      customerEmail: email,
      customerName: profile.name || customerData.name || 'Customer',
      productId: cleanProductId,
      productName: product.name || 'Fruit',
      orderId: cleanOrderId,
      rating: numericRating,
      comment: cleanComment,
      createdAt: FieldValue.serverTimestamp(),
    };

    // PREVENT DUPLICATE REVIEWS
    const saved = await db.runTransaction(async transaction => {
      const existing = await transaction.get(feedbackRef);

      if (existing.exists) {
        return false;
      }

      transaction.set(feedbackRef, feedback);

      return true;
    });

    if (!saved) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this product for this order.',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully.',
      feedbackId,
    });

  } catch (error) {
    console.error('SUBMIT FEEDBACK ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to submit feedback.',
    });
  }
};

// CUSTOMER: GET PRODUCT REVIEWS
export const getProductFeedback = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required.',
      });
    }

    const snapshot = await db
      .collection('feedback')
      .where('productId', '==', String(productId))
      .get();

    const feedback = snapshot.docs.map(doc => {
      const data = doc.data();

      return {
        id: doc.id,
        customerName: data.customerName || 'Customer',
        rating: data.rating || 0,
        comment: data.comment || '',
        createdAt: data.createdAt || null,
      };
    });

    // NEWEST FIRST
    feedback.sort((a, b) => {
      const dateA = a.createdAt?.toDate
        ? a.createdAt.toDate().getTime()
        : 0;

      const dateB = b.createdAt?.toDate
        ? b.createdAt.toDate().getTime()
        : 0;

      return dateB - dateA;
    });

    const averageRating = feedback.length
      ? feedback.reduce((sum, item) => sum + item.rating, 0) /
        feedback.length
      : 0;

    return res.status(200).json({
      success: true,
      totalFeedback: feedback.length,
      averageRating: Number(averageRating.toFixed(1)),
      feedback,
    });

  } catch (error) {
    console.error('GET PRODUCT FEEDBACK ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve product feedback.',
    });
  }
};
