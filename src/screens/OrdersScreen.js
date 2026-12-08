
import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import API from '../data/api';

const GREEN = '#16834A';

const OrdersScreen = ({navigation}) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      setError('');

      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        setError('Please login to view your orders.');
        setOrders([]);
        return;
      }

      const response = await API.get('/orders/my', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        setOrders(response.data.orders || []);
      } else {
        setError(response.data.message || 'Unable to load orders.');
      }
    } catch (err) {
      console.error(
        'FETCH ORDERS ERROR:',
        err.response?.data || err.message,
      );

      setError(
        err.response?.data?.message ||
          'Unable to load your orders. Please try again.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchOrders();
    }, []),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const formatDate = date => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Date unavailable';
    }

    return parsedDate.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = status => {
    switch ((status || '').toLowerCase()) {
      case 'delivered':
        return '#16834A';
      case 'cancelled':
        return '#D32F2F';
      case 'shipped':
        return '#1976D2';
      default:
        return '#D18A16';
    }
  };

  const renderOrder = ({item}) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View>
          <Text style={styles.orderLabel}>ORDER ID</Text>
          <Text style={styles.orderId}>
            #{item.orderId}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                `${getStatusColor(item.orderStatus)}18`,
            },
          ]}>
          <Text
            style={[
              styles.statusText,
              {color: getStatusColor(item.orderStatus)},
            ]}>
            {item.orderStatus || 'Placed'}
          </Text>
        </View>
      </View>

      <Text style={styles.date}>
        {formatDate(item.createdAt)}
      </Text>

      <View style={styles.divider} />

      <Text style={styles.sectionTitle}>
        Ordered Items
      </Text>

      {item.items?.map((product, index) => (
        <View
          key={`${product.productId || product.name}-${index}`}
          style={styles.productRow}>
          <View style={styles.productInfo}>
            <Text style={styles.productName}>
              {product.name}
            </Text>
            <Text style={styles.productQuantity}>
              {product.quantity} {product.unit || 'unit'} × ₹
              {Number(product.price || 0).toFixed(2)}
            </Text>
          </View>

          <Text style={styles.productPrice}>
            ₹{Number(product.itemTotal || 0).toFixed(2)}
          </Text>
        </View>
      ))}

      <View style={styles.divider} />

      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Payment Method</Text>
        <Text style={styles.infoValue}>
          {item.paymentMethod === 'COD'
            ? 'Cash on Delivery'
            : item.paymentMethod}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Payment Status</Text>
        <Text style={styles.infoValue}>
          {item.paymentStatus || 'Pending'}
        </Text>
      </View>

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Amount</Text>
        <Text style={styles.totalAmount}>
          ₹{Number(item.totalAmount || 0).toFixed(2)}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={GREEN} />
        <Text style={styles.loadingText}>
          Loading your orders...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View>
          <Text style={styles.heading}>My Orders</Text>
          <Text style={styles.subtitle}>
            Track your fruit orders
          </Text>
        </View>
      </View>

      {error ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>
            Unable to load orders
          </Text>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity
            style={styles.shopButton}
            onPress={() => {
              setLoading(true);
              fetchOrders();
            }}>
            <Text style={styles.shopButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.orderId}
          renderItem={renderOrder}
          contentContainerStyle={
            orders.length === 0
              ? styles.emptyList
              : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[GREEN]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🛒</Text>
              <Text style={styles.emptyTitle}>
                No Orders Yet
              </Text>
              <Text style={styles.emptyText}>
                Your placed orders will appear here.
              </Text>

              <TouchableOpacity
                style={styles.shopButton}
                onPress={() => navigation.navigate('Home')}>
                <Text style={styles.shopButtonText}>
                  Start Shopping
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F0F5F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  backText: {
    fontSize: 30,
    color: '#222222',
    marginTop: -4,
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#222222',
  },
  subtitle: {
    fontSize: 13,
    color: '#777777',
    marginTop: 3,
  },
  listContent: {
    padding: 16,
    paddingBottom: 30,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderLabel: {
    fontSize: 11,
    color: '#888888',
    fontWeight: '600',
  },
  orderId: {
    fontSize: 15,
    fontWeight: '800',
    color: '#222222',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  date: {
    fontSize: 12,
    color: '#888888',
    marginTop: 9,
  },
  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#333333',
    marginBottom: 12,
  },
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  productInfo: {
    flex: 1,
    paddingRight: 10,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333333',
  },
  productQuantity: {
    fontSize: 12,
    color: '#888888',
    marginTop: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333333',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 13,
    color: '#777777',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333333',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: GREEN,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 12,
    color: '#777777',
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  emptyIcon: {
    fontSize: 55,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#222222',
  },
  emptyText: {
    fontSize: 14,
    color: '#777777',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  shopButton: {
    backgroundColor: GREEN,
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 20,
  },
  shopButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

export default OrdersScreen;
