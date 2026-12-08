import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from 'react';

import {getAvailableFruits} from '../services/fruitService';

const CartContext = createContext(null);

export const CartProvider = ({children}) => {
  const [cart, setCart] = useState({});
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const addToCart = useCallback(id => {
    setCart(previous => ({
      ...previous,
      [id]: (previous[id] || 0) + 1,
    }));
  }, []);

  const removeFromCart = useCallback(id => {
    setCart(previous => {
      const quantity = (previous[id] || 0) - 1;
      const next = {...previous};

      if (quantity <= 0) {
        delete next[id];
      } else {
        next[id] = quantity;
      }

      return next;
    });
  }, []);

      const clearCart = useCallback(() => {
      setCart({});
    }, []);

    

  const cartCount = useMemo(
    () => Object.values(cart).reduce((sum, qty) => sum + qty, 0),
    [cart],
  );

  const cartTotal = useMemo(
    () =>
      products.reduce(
        (sum, item) => sum + Number(item.price || 0) * (cart[item.id] || 0),
        0,
      ),
    [cart, products],
  );

  const value = useMemo(
    () => ({
      cart,
      products,
      loading,
      error,
      fetchProducts,
      addToCart,
      removeFromCart,
      clearCart,
      cartCount,
      cartTotal,
    }),
    [
    cart,
    products,
    loading,
    error,
    fetchProducts,
    addToCart,
    removeFromCart,
    clearCart,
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
