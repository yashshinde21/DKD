
import {db} from '../config/firebaseAdmin.js';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import {Buffer} from 'node:buffer';

// Initialize Razorpay using backend environment variables.
const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay API credentials are not configured.');
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
};

// Validate cart and calculate prices using Firestore.
const prepareOrder = async (customerEmail, items, shippingAddress) => {
  if (!customerEmail) {
    throw new Error('Customer authentication required.');
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  if (
    !shippingAddress ||
    typeof shippingAddress.fullAddress !== 'string' ||
    !shippingAddress.fullAddress.trim()
  ) {
    throw new Error('Please select a valid delivery address.');
  }

  const customerSnapshot = await db
    .collection('customers')
    .doc(customerEmail)
    .get();

  if (!customerSnapshot.exists) {
    throw new Error('Customer profile not found.');
  }

  const customerData = customerSnapshot.data();
  const profile = customerData.profile || customerData;

  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const productId = item.productId;
    const quantity = Number(item.quantity);

    if (
      typeof productId !== 'string' ||
      !productId.trim() ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      throw new Error('Invalid product or quantity in your cart.');
    }

    const productSnapshot = await db
      .collection('fruits')
      .doc(productId)
      .get();

    if (!productSnapshot.exists) {
      throw new Error('A product in your cart no longer exists.');
    }

    const product = productSnapshot.data();

    if (product.available !== true) {
      throw new Error(
        `${product.name || 'A product'} is currently unavailable.`,
      );
    }

    const price = Number(product.price);

    if (!Number.isFinite(price) || price < 0) {
      throw new Error('Invalid product price in the catalogue.');
    }

    const itemTotal = price * quantity;

    orderItems.push({
      productId,
      name: product.name || 'Fruit',
      price,
      quantity,
      unit: product.unit || '',
      imageUrl: product.imageUrl || '',
      itemTotal,
    });

    subtotal += itemTotal;
  }

  const deliveryCharge = 0;
  const totalAmount = Number((subtotal + deliveryCharge).toFixed(2));

  return {
    customerEmail,
    customerName: profile.name || customerData.name || '',
    customerPhone: profile.phone || customerData.phone || '',
    items: orderItems,
    shippingAddress: {...shippingAddress},
    subtotal,
    deliveryCharge,
    totalAmount,
  };
};

// Existing COD order API.
export const placeOrder = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {items, shippingAddress, paymentMethod} = req.body;

    if (paymentMethod !== 'COD') {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method.',
      });
    }

    const details = await prepareOrder(
      customerEmail,
      items,
      shippingAddress,
    );

    const orderRef = db.collection('orders').doc();

    const orderData = {
      ...details,
      orderId: orderRef.id,
      paymentMethod: 'COD',
      paymentStatus: 'pending',
      orderStatus: 'placed',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await orderRef.set(orderData);

    return res.status(201).json({
      success: true,
      message: 'Your order has been placed successfully.',
      orderId: orderRef.id,
      order: orderData,
    });
  } catch (error) {
    console.error('PLACE ORDER ERROR:', error);

    const clientError = [
      'Customer authentication required.',
      'Your cart is empty.',
      'Please select a valid delivery address.',
      'Customer profile not found.',
      'Invalid product or quantity in your cart.',
      'A product in your cart no longer exists.',
      'Invalid product price in the catalogue.',
    ].includes(error.message) ||
      error.message?.includes('currently unavailable.');

    return res.status(clientError ? 400 : 500).json({
      success: false,
      message: clientError
        ? error.message
        : 'Unable to place your order. Please try again.',
    });
  }
};


export const placeBulkCODOrder = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const { enquiryId, shippingAddress } = req.body;

    if (!customerEmail || !enquiryId) {
      return res.status(400).json({
        success: false,
        message: 'Customer authentication and enquiry ID are required.',
      });
    }

    if (
      !shippingAddress ||
      typeof shippingAddress.fullAddress !== 'string' ||
      !shippingAddress.fullAddress.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid delivery address.',
      });
    }

    const enquiryRef = db.collection('bulkEnquiries').doc(enquiryId);
    const orderRef = db.collection('orders').doc();

    const result = await db.runTransaction(async transaction => {
      const enquirySnapshot = await transaction.get(enquiryRef);

      if (!enquirySnapshot.exists) {
        throw new Error('Bulk enquiry not found.');
      }

      const enquiry = enquirySnapshot.data();

      if (enquiry.customerEmail?.trim().toLowerCase() !== customerEmail) {
        throw new Error('You are not authorized to accept this quotation.');
      }

      if (enquiry.status === 'confirmed' && enquiry.orderId) {
        return {
          alreadyPlaced: true,
          orderId: enquiry.orderId,
        };
      }

      if (enquiry.status !== 'quotation_sent' || !enquiry.quotation) {
        throw new Error('This quotation is no longer available for acceptance.');
      }

      const quotation = enquiry.quotation;

      if (
        !Array.isArray(quotation.items) ||
        quotation.items.length === 0 ||
        !Number.isFinite(Number(quotation.grandTotal))
      ) {
        throw new Error('Invalid quotation details.');
      }

      const customerSnapshot = await transaction.get(
        db.collection('customers').doc(customerEmail),
      );

      if (!customerSnapshot.exists) {
        throw new Error('Customer profile not found.');
      }

      const customerData = customerSnapshot.data();
      const profile = customerData.profile || customerData;

      const orderItems = quotation.items.map(item => ({
        name: item.fruitName,
        price: Number(item.unitPrice),
        quantity: Number(item.quantity),
        unit: item.unit || 'kg',
        itemTotal: Number(item.itemTotal),
        imageUrl: '',
      }));

      const orderData = {
        orderId: orderRef.id,
        customerEmail,
        customerName: profile.name || customerData.name || '',
        customerPhone: profile.phone || customerData.phone || '',
        items: orderItems,
        shippingAddress: { ...shippingAddress },
        subtotal: Number(quotation.subtotal),
        deliveryCharge: Number(quotation.deliveryCharge),
        totalAmount: Number(quotation.grandTotal),
        paymentMethod: 'COD',
        paymentStatus: 'pending',
        orderStatus: 'placed',
        orderType: 'bulk',
        bulkEnquiryId: enquiryId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      transaction.set(orderRef, orderData);

      transaction.update(enquiryRef, {
        status: 'confirmed',
        customerAccepted: true,
        acceptedAt: new Date(),
        orderId: orderRef.id,
        paymentMethod: 'COD',
        updatedAt: new Date(),
      });

      return {
        alreadyPlaced: false,
        orderId: orderRef.id,
        order: orderData,
      };
    });

    return res.status(201).json({
      success: true,
      message: result.alreadyPlaced
        ? 'This quotation already has an order.'
        : 'Bulk COD order placed successfully.',
      orderId: result.orderId,
      order: result.order || null,
    });
  } catch (error) {
    console.error('PLACE BULK COD ORDER ERROR:', error);

    const clientErrors = [
      'Bulk enquiry not found.',
      'You are not authorized to accept this quotation.',
      'This quotation is no longer available for acceptance.',
      'Invalid quotation details.',
      'Customer profile not found.',
    ];

    return res.status(
      clientErrors.includes(error.message) ? 400 : 500,
    ).json({
      success: false,
      message: error.message || 'Unable to place bulk order.',
    });
  }
};


// Create Razorpay payment order.
export const createRazorpayOrder = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {items, shippingAddress} = req.body;

    const details = await prepareOrder(
      customerEmail,
      items,
      shippingAddress,
    );

    const amountPaise = Math.round(details.totalAmount * 100);

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment amount.',
      });
    }

    const razorpay = getRazorpay();

    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `DKD${Date.now()}`,
      notes: {
        customerEmail,
      },
    });

    // Save the trusted order details before payment begins.
    await db.collection('payment_attempts').doc(razorpayOrder.id).set({
      razorpayOrderId: razorpayOrder.id,
      customerEmail,
      amountPaise,
      currency: 'INR',
      details,
      status: 'created',
      createdAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      customerName: details.customerName,
      customerEmail,
      customerPhone: details.customerPhone,
    });
  } catch (error) {
    console.error('CREATE RAZORPAY ORDER ERROR:', error);

    return res.status(400).json({
      success: false,
      message: error.message || 'Unable to start online payment.',
    });
  }
};

// Verify Razorpay payment and save the actual customer order.
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !customerEmail ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification details are incomplete.',
      });
    }

    const attemptRef = db
      .collection('payment_attempts')
      .doc(razorpay_order_id);

    const attemptSnapshot = await attemptRef.get();

    if (!attemptSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: 'Payment order not found.',
      });
    }

    const attempt = attemptSnapshot.data();

    if (attempt.customerEmail !== customerEmail) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to verify this payment.',
      });
    }

    // Idempotency: don't create another order for the same payment.
    if (attempt.status === 'paid' && attempt.orderId) {
      return res.status(200).json({
        success: true,
        message: 'Payment was already verified.',
        orderId: attempt.orderId,
      });
    }

    if (attempt.status !== 'created') {
      return res.status(400).json({
        success: false,
        message: 'This payment attempt cannot be verified.',
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new Error('Razorpay secret is not configured.');
    }

    // Verify signature using the server's stored Razorpay order ID.
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(razorpay_signature);

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed.',
      });
    }

    // Confirm payment status and amount directly with Razorpay.
    const razorpay = getRazorpay();
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== attempt.amountPaise ||
      payment.currency !== attempt.currency ||
      payment.status !== 'captured'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Payment is not captured or payment details do not match.',
      });
    }

    const orderRef = db.collection('orders').doc();

    const orderData = {
      ...attempt.details,
      orderId: orderRef.id,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'paid',
      orderStatus: 'placed',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Atomically create the order and mark the attempt as paid.
    await db.runTransaction(async transaction => {
      const latestAttempt = await transaction.get(attemptRef);

      if (!latestAttempt.exists) {
        throw new Error('Payment attempt not found.');
      }

      const latestData = latestAttempt.data();

      if (latestData.status === 'paid' && latestData.orderId) {
        return;
      }

      if (
        latestData.status !== 'created' ||
        latestData.customerEmail !== customerEmail
      ) {
        throw new Error('Payment attempt has already been processed.');
      }

      transaction.set(orderRef, orderData);

      transaction.update(attemptRef, {
        status: 'paid',
        orderId: orderRef.id,
        razorpayPaymentId: razorpay_payment_id,
        updatedAt: new Date(),
      });
    });

const finalAttempt = await attemptRef.get();
const savedOrderId = finalAttempt.data().orderId;

const savedOrderSnapshot = await db
  .collection('orders')
  .doc(savedOrderId)
  .get();

return res.status(200).json({
  success: true,
  message: 'Payment verified and order placed successfully.',
  orderId: savedOrderId,
  order: savedOrderSnapshot.data(),
});
  } catch (error) {
    console.error('VERIFY RAZORPAY PAYMENT ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to verify payment. Please contact support if money was deducted.',
    });
  }
};

// Existing customer order history.
export const getMyOrders = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const snapshot = await db
      .collection('orders')
      .where('customerEmail', '==', customerEmail)
      .get();

    const orders = snapshot.docs.map(doc => {
      const data = doc.data();

      return {
        ...data,
        orderId: doc.id,
        createdAt: data.createdAt?.toDate
          ? data.createdAt.toDate().toISOString()
          : null,
        updatedAt: data.updatedAt?.toDate
          ? data.updatedAt.toDate().toISOString()
          : null,
      };
    });

    orders.sort(
      (a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    );

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error('GET MY ORDERS ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your orders.',
    });
  }
};

// Existing order cancellation.
export const cancelOrder = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {orderId} = req.params;

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required.',
      });
    }

    const orderRef = db.collection('orders').doc(orderId);

    const result = await db.runTransaction(async transaction => {
      const orderSnapshot = await transaction.get(orderRef);

      if (!orderSnapshot.exists) {
        return {status: 404, message: 'Order not found.'};
      }

      const order = orderSnapshot.data();

      if (order.customerEmail !== customerEmail) {
        return {status: 404, message: 'Order not found.'};
      }

      if (order.orderStatus !== 'placed') {
        return {
          status: 400,
          message: 'This order can no longer be cancelled.',
        };
      }

      transaction.update(orderRef, {
        orderStatus: 'cancelled',
        updatedAt: new Date(),
      });

      return {
        status: 200,
        message: 'Order cancelled successfully.',
      };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error('CANCEL ORDER BACKEND ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to cancel order. Please try again.',
    });
  }
};

// Admin: Fetch all customer orders
export const getAllOrders = async (req, res) => {
  try {
    const snapshot = await db.collection('orders').get();

    const orders = snapshot.docs.map(doc => {
      const data = doc.data();

      return {
        ...data,
        orderId: doc.id,
        createdAt: data.createdAt?.toDate
          ? data.createdAt.toDate().toISOString()
          : null,
        updatedAt: data.updatedAt?.toDate
          ? data.updatedAt.toDate().toISOString()
          : null,
      };
    });

    orders.sort(
      (a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    );

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error('GET ALL ORDERS ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch all orders.',
    });
  }
};


 // Admin: Update order status

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { orderStatus } = req.body;

    const allowedStatuses = [
      "confirmed",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    const orderRef = db.collection("orders").doc(orderId);
    const orderSnapshot = await orderRef.get();

    if (!orderSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderSnapshot.data();

    const validTransitions = {
      placed: ["confirmed", "cancelled"],
      confirmed: ["shipped"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: [],
    };

    if (!validTransitions[order.orderStatus]?.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change order status from ${order.orderStatus} to ${orderStatus}.`,
      });
    }

    await orderRef.update({
      orderStatus,
      updatedAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: `Order ${orderStatus} successfully.`,
    });
  } catch (error) {
    console.error("UPDATE ORDER STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status.",
    });
  }
};
