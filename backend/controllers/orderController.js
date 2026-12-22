
import {db} from '../config/firebaseAdmin.js';

export const placeOrder = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();

    const {items, shippingAddress, paymentMethod} = req.body;

    // Validate customer
    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Customer authentication required.',
      });
    }

    // Validate cart
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty.',
      });
    }

    // Validate delivery address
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

    // Only COD is enabled for now
    if (paymentMethod !== 'COD') {
      return res.status(400).json({
        success: false,
        message: 'Only Cash on Delivery is currently available.',
      });
    }

    // Get customer details
    const customerRef = db.collection('customers').doc(customerEmail);
    const customerSnapshot = await customerRef.get();

    if (!customerSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found.',
      });
    }

    const customerData = customerSnapshot.data();
    const profile = customerData.profile || customerData;

    // Validate and fetch actual product prices from Firestore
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
        return res.status(400).json({
          success: false,
          message: 'Invalid product or quantity in your cart.',
        });
      }

      const productSnapshot = await db
        .collection('fruits')
        .doc(productId)
        .get();

      if (!productSnapshot.exists) {
        return res.status(400).json({
          success: false,
          message: 'A product in your cart no longer exists.',
          productId,
        });
      }

      const product = productSnapshot.data();

      if (product.available !== true) {
        return res.status(400).json({
          success: false,
          message: `${product.name || 'A product'} is currently unavailable.`,
        });
      }

      const price = Number(product.price);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product price in the catalogue.',
          productId,
        });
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

    // Delivery charge is temporarily zero.
    // We can add your delivery-charge rules later.
    const deliveryCharge = 0;
    const totalAmount = subtotal + deliveryCharge;

    const orderRef = db.collection('orders').doc();

    const orderData = {
      orderId: orderRef.id,
      customerEmail,
      customerName: profile.name || customerData.name || '',
      customerPhone: profile.phone || customerData.phone || '',
      items: orderItems,
      shippingAddress: {
        ...shippingAddress,
      },
      paymentMethod: 'COD',
      paymentStatus: 'pending',
      orderStatus: 'placed',
      subtotal,
      deliveryCharge,
      totalAmount,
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

    return res.status(500).json({
      success: false,
      message: 'Unable to place your order. Please try again.',
    });
  }
};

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
        return {
          status: 404,
          message: 'Order not found.',
        };
      }

      const order = orderSnapshot.data();

      if (order.customerEmail !== customerEmail) {
        return {
          status: 404,
          message: 'Order not found.',
        };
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