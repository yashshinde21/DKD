
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '../data/api';

const WishlistContext = createContext(null);

export const WishlistProvider = ({children}) => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch the logged-in customer's wishlist
  const refreshWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        setWishlist([]);
        return;
      }

      const response = await API.get('/wishlist', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setWishlist(response.data?.wishlist?.items || []);
    } catch (err) {
      console.error(
        'FETCH WISHLIST ERROR:',
        err.response?.data || err.message,
      );
      setError('Unable to load wishlist.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Add fruit to wishlist
  const addToWishlist = useCallback(async productId => {
    try {
      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        throw new Error('Please login to use wishlist.');
      }

      const id = String(productId);

      await API.post(
        '/wishlist/add',
        {productId: id},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setWishlist(previous =>
        previous.includes(id) ? previous : [...previous, id],
      );

      return true;
    } catch (err) {
      console.error(
        'ADD WISHLIST ERROR:',
        err.response?.data || err.message,
      );
      throw err;
    }
  }, []);

  // Remove fruit from wishlist
  const removeFromWishlist = useCallback(async productId => {
    try {
      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        throw new Error('Please login to use wishlist.');
      }

      const id = String(productId);

      await API.delete(`/wishlist/${encodeURIComponent(id)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setWishlist(previous =>
        previous.filter(item => item !== id),
      );

      return true;
    } catch (err) {
      console.error(
        'REMOVE WISHLIST ERROR:',
        err.response?.data || err.message,
      );
      throw err;
    }
  }, []);

  // Check whether a fruit is in wishlist
  const isWishlisted = useCallback(
    productId => wishlist.includes(String(productId)),
    [wishlist],
  );

  // Clear only local wishlist state during logout
  const clearLocalWishlist = useCallback(() => {
    setWishlist([]);
    setError(null);
  }, []);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const value = useMemo(
    () => ({
      wishlist,
      loading,
      error,
      refreshWishlist,
      addToWishlist,
      removeFromWishlist,
      isWishlisted,
      clearLocalWishlist,
      wishlistCount: wishlist.length,
    }),
    [
      wishlist,
      loading,
      error,
      refreshWishlist,
      addToWishlist,
      removeFromWishlist,
      isWishlisted,
      clearLocalWishlist,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      'useWishlist must be used inside WishlistProvider',
    );
  }

  return context;
};
