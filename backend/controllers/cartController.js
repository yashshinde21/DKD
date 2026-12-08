
import {db} from '../config/firebaseAdmin.js';

// Get the logged-in customer's cart
export const getCart = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const cartRef = db.collection('carts').doc(customerEmail);
    const cartSnapshot = await cartRef.get();

    if (!cartSnapshot.exists) {
      return res.status(200).json({
        success: true,
        cart: {items: []},
      });
    }

    return res.status(200).json({
      success: true,
      cart: cartSnapshot.data(),
    });
  } catch (error) {
    console.error('GET CART ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your cart.',
    });
  }
};

export const addToCart = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {productId, quantity = 1} = req.body;

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (
      typeof productId !== 'string' ||
      !productId.trim() ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product or quantity.',
      });
    }

    // Check whether the product exists and is available
    const productRef = db.collection('fruits').doc(productId);
    const productSnapshot = await productRef.get();

    if (!productSnapshot.exists ||
        productSnapshot.data().available !== true) {
      return res.status(400).json({
        success: false,
        message: 'This product is currently unavailable.',
      });
    }

    const cartRef = db.collection('carts').doc(customerEmail);

    await db.runTransaction(async transaction => {
      const cartSnapshot = await transaction.get(cartRef);

      const cartData = cartSnapshot.exists
        ? cartSnapshot.data()
        : {};

      const items = cartData.items || {};

      items[productId] = (items[productId] || 0) + quantity;

      transaction.set(cartRef, {
        email: customerEmail,
        items,
        updatedAt: new Date(),
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Product added to cart.',
    });
  } catch (error) {
    console.error('ADD TO CART ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to add product to cart.',
    });
  }
};



export const removeFromCart = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {productId} = req.params;

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required.',
      });
    }

    const cartRef = db.collection('carts').doc(customerEmail);

    await db.runTransaction(async transaction => {
      const cartSnapshot = await transaction.get(cartRef);

      if (!cartSnapshot.exists) {
        return;
      }

      const items = cartSnapshot.data().items || {};

      if (items[productId]) {
        delete items[productId];
      }

      transaction.update(cartRef, {
        items,
        updatedAt: new Date(),
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Product removed from cart.',
    });
  } catch (error) {
    console.error('REMOVE FROM CART ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to remove product from cart.',
    });
  }
};


export const updateCartItem = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {productId, quantity} = req.body;

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (
      typeof productId !== 'string' ||
      !productId.trim() ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product or quantity.',
      });
    }

    const cartRef = db.collection('carts').doc(customerEmail);

    const result = await db.runTransaction(async transaction => {
      const cartSnapshot = await transaction.get(cartRef);

      if (!cartSnapshot.exists) {
        return false;
      }

      const items = cartSnapshot.data().items || {};

      if (!items[productId]) {
        return false;
      }

      items[productId] = quantity;

      transaction.update(cartRef, {
        items,
        updatedAt: new Date(),
      });

      return true;
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in your cart.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Cart quantity updated.',
    });
  } catch (error) {
    console.error('UPDATE CART ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to update cart quantity.',
    });
  }
};


export const clearCart = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const cartRef = db.collection('carts').doc(customerEmail);

    await cartRef.set({
      email: customerEmail,
      items: {},
      updatedAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: 'Cart cleared successfully.',
    });
  } catch (error) {
    console.error('CLEAR CART ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to clear your cart.',
    });
  }
};


