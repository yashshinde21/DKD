
import {db} from '../config/firebaseAdmin.js';

// Get the logged-in customer's wishlist
export const getWishlist = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const wishlistRef = db.collection('wishlists').doc(customerEmail);
    const wishlistSnapshot = await wishlistRef.get();

    if (!wishlistSnapshot.exists) {
      return res.status(200).json({
        success: true,
        wishlist: {items: []},
      });
    }

    return res.status(200).json({
      success: true,
      wishlist: wishlistSnapshot.data(),
    });
  } catch (error) {
    console.error('GET WISHLIST ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your wishlist.',
    });
  }
};

// Add a fruit to wishlist
export const addToWishlist = async (req, res) => {
  try {
    const customerEmail = req.user.email?.trim().toLowerCase();
    const {productId} = req.body;

    if (!customerEmail) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (typeof productId !== 'string' || !productId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required.',
      });
    }

    const productRef = db.collection('fruits').doc(productId);
    const productSnapshot = await productRef.get();

    if (
      !productSnapshot.exists ||
      productSnapshot.data().available !== true
    ) {
      return res.status(400).json({
        success: false,
        message: 'This product is currently unavailable.',
      });
    }

    const wishlistRef = db.collection('wishlists').doc(customerEmail);

    await db.runTransaction(async transaction => {
      const wishlistSnapshot = await transaction.get(wishlistRef);

      const wishlistData = wishlistSnapshot.exists
        ? wishlistSnapshot.data()
        : {};

      const items = wishlistData.items || [];

      if (!items.includes(productId)) {
        items.push(productId);
      }

      transaction.set(wishlistRef, {
        email: customerEmail,
        items,
        updatedAt: new Date(),
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Product added to wishlist.',
    });
  } catch (error) {
    console.error('ADD TO WISHLIST ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to add product to wishlist.',
    });
  }
};

// Remove a fruit from wishlist
export const removeFromWishlist = async (req, res) => {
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

    const wishlistRef = db.collection('wishlists').doc(customerEmail);

    await db.runTransaction(async transaction => {
      const wishlistSnapshot = await transaction.get(wishlistRef);

      if (!wishlistSnapshot.exists) {
        return;
      }

      const items = wishlistSnapshot.data().items || [];
      const updatedItems = items.filter(id => id !== productId);

      transaction.update(wishlistRef, {
        items: updatedItems,
        updatedAt: new Date(),
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Product removed from wishlist.',
    });
  } catch (error) {
    console.error('REMOVE FROM WISHLIST ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to remove product from wishlist.',
    });
  }
};
