
import jwt from 'jsonwebtoken';
import { db } from '../config/firebaseAdmin.js';

export const authenticateAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication token required.',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.email || decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access denied.',
      });
    }

    const email = decoded.email.trim().toLowerCase();

    // Check that this admin is still active in Firestore
    const adminSnapshot = await db.collection('admins').doc(email).get();

    if (!adminSnapshot.exists) {
      return res.status(403).json({
        success: false,
        message: 'Admin account not found.',
      });
    }

    const admin = adminSnapshot.data();

    if (admin.active !== true || admin.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access is disabled.',
      });
    }

    req.user = {
      email,
      role: 'admin',
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired admin session.',
    });
  }
};
