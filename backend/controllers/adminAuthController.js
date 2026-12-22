import jwt from 'jsonwebtoken';
import { generateOTP, hashOTP, verifyOTP } from '../utils/otp.js';
import { sendOTPEmail } from '../config/email.js';
import { db } from '../config/firebaseAdmin.js';

const otpStore = new Map();

const OTP_EXPIRY = 5 * 60 * 1000;
const RESEND_COOLDOWN = 60 * 1000;
const MAX_ATTEMPTS = 5;

// SEND ADMIN OTP
export const sendAdminOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    const adminRef = db.collection('admins').doc(email);
    const adminSnapshot = await adminRef.get();

    if (!adminSnapshot.exists) {
      return res.status(403).json({
        success: false,
        message: 'This email is not authorized for admin access.',
      });
    }

    const admin = adminSnapshot.data();

    if (admin.active !== true || admin.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access is disabled.',
      });
    }

    const existing = otpStore.get(email);
    const now = Date.now();

    if (existing && now - existing.createdAt < RESEND_COOLDOWN) {
      return res.status(429).json({
        success: false,
        message: 'Please wait before requesting another OTP.',
      });
    }

    const otp = generateOTP();

    // Reserve the slot first so a double tap cannot send two emails
    // (the second OTP would overwrite the first one).
    otpStore.set(email, {
      hash: hashOTP(otp),
      expiresAt: now + OTP_EXPIRY,
      createdAt: now,
      attempts: 0,
    });

    try {
      await sendOTPEmail(email, otp);
    } catch (emailError) {
      otpStore.delete(email);
      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: 'Admin OTP sent successfully.',
    });
  } catch (error) {
    console.error('Admin Send OTP Error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to send OTP.',
    });
  }
};

// VERIFY ADMIN OTP
export const verifyAdminOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid email and six-digit OTP.',
      });
    }

    const record = otpStore.get(email);

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'OTP not found. Request a new OTP.',
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(email);

      return res.status(400).json({
        success: false,
        message: 'OTP expired. Request a new OTP.',
      });
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      otpStore.delete(email);

      return res.status(429).json({
        success: false,
        message: 'Maximum attempts reached.',
      });
    }

    const isValidOTP = verifyOTP(otp, record.hash);

    if (!isValidOTP) {
      record.attempts += 1;

      if (record.attempts >= MAX_ATTEMPTS) {
        otpStore.delete(email);
      }

      return res.status(400).json({
        success: false,
        message: 'Incorrect OTP.',
        attemptsRemaining: MAX_ATTEMPTS - record.attempts,
      });
    }

    otpStore.delete(email);

    // Recheck admin access at verification time
    const adminSnapshot = await db.collection('admins').doc(email).get();

    if (!adminSnapshot.exists) {
      return res.status(403).json({
        success: false,
        message: 'Admin access denied.',
      });
    }

    const admin = adminSnapshot.data();

    if (admin.active !== true || admin.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access disabled.',
      });
    }

    const token = jwt.sign(
      {
        email,
        role: 'admin',
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    return res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      token,
      user: {
        email,
        role: 'admin',
      },
    });
  } catch (error) {
    console.error('Admin Verify OTP Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Admin login failed.',
    });
  }
};
