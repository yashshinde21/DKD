
import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../data/api';
import {getAvailableFruits} from '../services/fruitService';

const CartContext = createContext(null);

export const CartProvider = ({children}) => {
  const [cart, setCart] = useState({});
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Always holds the latest cart so callbacks can stay stable.
  const cartRef = useRef({});
  cartRef.current = cart;

  // Load fruits from Firestore.
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const fruitList = await getAvailableFruits();
      setProducts(fruitList);
    } catch (err) {
      console.error('Fruit loading error:', err);
      setError(err.message || 'Unable to load fruits.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch the logged-in customer's cart from backend.
  const refreshCart = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        setCart({});
        return false;
      }

      const response = await API.get('/cart', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const savedItems = response.data?.cart?.items || {};

      setCart(savedItems);
      return true;
    } catch (err) {
      console.error(
        'FETCH CART ERROR:',
        err.response?.data || err.message,
      );

      setError(
        err.response?.data?.message || 'Unable to load your cart.',
      );

      return false;
    }
  }, []);

  // Add one fruit to the customer's cart.
  // The screen updates instantly; the server call runs in the background
  // and the change is rolled back only if it fails.
  const addToCart = useCallback(async id => {
    const token = await AsyncStorage.getItem('dkd_token');

    if (!token) {
      setError('Please login to add fruits to your cart.');
      return false;
    }

    setCart(previous => ({
      ...previous,
      [id]: (previous[id] || 0) + 1,
    }));
    setError(null);

    try {
      await API.post(
        '/cart/add',
        {productId: String(id), quantity: 1},
        {headers: {Authorization: `Bearer ${token}`}},
      );

      return true;
    } catch (err) {
      console.error(
        'ADD TO CART ERROR:',
        err.response?.data || err.message,
      );

      // Roll back the optimistic change.
      setCart(previous => {
        const next = {...previous};
        const qty = (next[id] || 1) - 1;

        if (qty <= 0) {
          delete next[id];
        } else {
          next[id] = qty;
        }

        return next;
      });

      setError(
        err.response?.data?.message || 'Unable to add fruit to cart.',
      );

      return false;
    }
  }, []);

  // Remove an entire fruit from the cart (optimistic).
  const deleteFromCart = useCallback(async id => {
    const token = await AsyncStorage.getItem('dkd_token');

    if (!token) {
      return false;
    }

    let removedQty = 0;

    setCart(previous => {
      removedQty = previous[id] || 0;
      const next = {...previous};
      delete next[id];
      return next;
    });

    try {
      await API.delete(`/cart/${encodeURIComponent(String(id))}`, {
        headers: {Authorization: `Bearer ${token}`},
      });

      return true;
    } catch (err) {
      console.error(
        'DELETE CART ITEM ERROR:',
        err.response?.data || err.message,
      );

      if (removedQty > 0) {
        setCart(previous => ({...previous, [id]: removedQty}));
      }

      setError(
        err.response?.data?.message || 'Unable to remove fruit.',
      );

      return false;
    }
  }, []);

  // Decrease the quantity of a fruit by one (optimistic).
  const removeFromCart = useCallback(async id => {
    const token = await AsyncStorage.getItem('dkd_token');
    const quantity = cartRef.current[id] || 0;

    if (!token || quantity <= 0) {
      return false;
    }

    if (quantity === 1) {
      return deleteFromCart(id);
    }

    setCart(previous => ({...previous, [id]: quantity - 1}));

    try {
      await API.patch(
        '/cart/update',
        {productId: String(id), quantity: quantity - 1},
        {headers: {Authorization: `Bearer ${token}`}},
      );

      return true;
    } catch (err) {
      console.error(
        'UPDATE CART ERROR:',
        err.response?.data || err.message,
      );

      setCart(previous => ({...previous, [id]: quantity}));

      setError(
        err.response?.data?.message || 'Unable to update cart quantity.',
      );

      return false;
    }
  }, [deleteFromCart]);

  // Clear the backend cart.
  const clearCart = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        return false;
      }

      await API.delete('/cart', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setCart({});
      return true;
    } catch (err) {
      console.error(
        'CLEAR CART ERROR:',
        err.response?.data || err.message,
      );

      setError(
        err.response?.data?.message || 'Unable to clear your cart.',
      );

      return false;
    }
  }, []);

  // Clear only local cart state during logout.
  // This does NOT delete the Firestore cart.
  const clearLocalCart = useCallback(() => {
    setCart({});
  }, []);

  // Load fruits when CartProvider mounts.
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Calculate total quantity of cart items.
  const cartCount = useMemo(
    () =>
      Object.values(cart).reduce(
        (sum, qty) => sum + qty,
        0,
      ),
    [cart],
  );

  // Calculate total cart price.
  const cartTotal = useMemo(
    () =>
      products.reduce(
        (sum, item) =>
          sum +
          Number(item.price || 0) * (cart[item.id] || 0),
        0,
      ),
    [cart, products],
  );

  // Share cart data and functions across screens.
  const value = useMemo(
    () => ({
      cart,
      products,
      loading,
      error,
      fetchProducts,
      refreshCart,
      addToCart,
      removeFromCart,
      deleteFromCart,
      clearCart,
      clearLocalCart,
      cartCount,
      cartTotal,
    }),
    [
      cart,
      products,
      loading,
      error,
      fetchProducts,
      refreshCart,
      addToCart,
      removeFromCart,
      deleteFromCart,
      clearCart,
      clearLocalCart,
      cartCount,
      cartTotal,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used inside <CartProvider>');
  }

  return context;
};
