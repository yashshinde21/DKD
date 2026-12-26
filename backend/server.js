
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import adminOrderRoutes from './routes/adminOrderRoutes.js';
import adminFruitRoutes from './routes/adminFruitRoutes.js';
import adminCustomerRoutes from './routes/adminCustomerRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import adminFeedbackRoutes from './routes/adminFeedbackRoutes.js';
import bulkEnquiryRoutes from './routes/bulkEnquiryRoutes.js';
import adminBulkEnquiryRoutes from './routes/adminBulkEnquiryRoutes.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);

// Middleware must run BEFORE routes
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

// Temporary API request logging
app.use((req, res, next) => {
  console.log(
    `[API REQUEST] ${req.method} ${req.path} - ${new Date().toISOString()}`
  );
  next();
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'DKD Fruits Backend is running!',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/admin/fruits', adminFruitRoutes);
app.use('/api/admin/customers', adminCustomerRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin/feedback', adminFeedbackRoutes);
app.use('/api/bulk-enquiries', bulkEnquiryRoutes);
app.use('/api/admin/bulk-enquiries', adminBulkEnquiryRoutes);

const PORT = process.env.PORT || 5050;

app.listen(PORT, '0.0.0.0', () => {
  console.log('================================');
  console.log(' DKD FRUITS BACKEND');
  console.log(` Server running on port ${PORT}`);
  console.log('================================');
});
