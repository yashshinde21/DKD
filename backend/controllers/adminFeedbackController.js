
import { db } from '../config/firebaseAdmin.js';

// ADMIN: GET ALL FEEDBACK
export const getAdminFeedback = async (req, res) => {
  try {
    const snapshot = await db
      .collection('feedback')
      .orderBy('createdAt', 'desc')
      .get();

    const feedback = snapshot.docs.map(doc => {
      const data = doc.data();

      return {
        id: doc.id,
        customerEmail: data.customerEmail || '',
        customerName: data.customerName || 'Customer',
        productId: data.productId || '',
        productName: data.productName || '',
        orderId: data.orderId || '',
        rating: data.rating || 0,
        comment: data.comment || '',
        createdAt: data.createdAt || null,
      };
    });

    return res.status(200).json({
      success: true,
      totalFeedback: feedback.length,
      feedback,
    });

  } catch (error) {
    console.error('ADMIN GET FEEDBACK ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve feedback.',
    });
  }
};
