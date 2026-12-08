import React, {useCallback, useState} from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert, Modal, Pressable,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import API from '../data/api';
import colors from '../theme/colors';
import {useCart} from '../context/CartContext';

const STEPS = ['Placed', 'Shipped', 'Delivered'];
const TABS = ['Active', 'Past'];
const STATUS = {
  delivered: {color: '#16834A', icon: 'check-circle', title: 'Delivered'},
  cancelled: {color: '#D32F2F', icon: 'close-circle', title: 'Cancelled'},
  shipped: {color: '#1976D2', icon: 'truck-delivery', title: 'On the way'},
  placed: {color: '#B97509', icon: 'clock', title: 'Order placed'},
};

const statusKey = order => (order.orderStatus || 'placed').toLowerCase();
const isPast = order => ['delivered', 'cancelled'].includes(statusKey(order));
const money = value => `₹${Number(value || 0).toFixed(2)}`;
const formatDate = value => {
  const date = new Date(value);
  return !value || Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString('en-IN', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
      });
};

const authConfig = async () => {
  const token = await AsyncStorage.getItem('dkd_token');
  return token ? {headers: {Authorization: `Bearer ${token}`}} : null;
};

const OrderCard = ({order, cancelling, onReorder, onCancel}) => {
  const [open, setOpen] = useState(false);
  const key = statusKey(order);
  const status = STATUS[key] || {...STATUS.placed, title: order.orderStatus};
  const step = key === 'shipped' ? 1 : 0;
  const items = order.items || [];

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Icon name={status.icon} size={34} color={status.color} />
        <View style={styles.grow}>
          <Text style={styles.title}>{status.title}</Text>
          <Text style={styles.muted}>{formatDate(order.createdAt)}</Text>
        </View>
        <Text style={styles.total}>{money(order.totalAmount)}</Text>
      </View>

      {!isPast(order) && (
        <View style={styles.track}>
          {STEPS.map((label, i) => (
            <View key={label} style={styles.step}>
              <View style={[styles.bar, i <= step && styles.barDone]} />
              <Text style={[styles.muted, i <= step && styles.stepDone]}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={styles.summary}
        accessibilityRole="button"
        accessibilityState={{expanded: open}}
        onPress={() => setOpen(!open)}>
        <Text style={[styles.body, styles.flex]} numberOfLines={open ? 1 : 2}>
          {open
            ? `Order #${order.orderId}`
            : items.map(p => `${p.name} × ${p.quantity}`).join(', ')}
        </Text>
        <Text style={styles.link}>{open ? 'Hide' : 'Details'}</Text>
        <Icon
          name={open ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.primary}
        />
      </TouchableOpacity>

      {open && (
        <View>
          {items.map((p, i) => (
            <View key={`${p.productId || p.name}-${i}`} style={styles.line}>
              <View style={styles.flex}>
                <Text style={styles.body}>{p.name}</Text>
                <Text style={styles.muted}>
                  {p.quantity} {p.unit || 'unit'} × {money(p.price)}
                </Text>
              </View>
              <Text style={styles.body}>{money(p.itemTotal)}</Text>
            </View>
          ))}
          <View style={styles.line}>
            <Text style={styles.muted}>Payment</Text>
            <Text style={styles.body}>
              {order.paymentMethod === 'COD'
                ? 'Cash on Delivery'
                : order.paymentMethod || 'N/A'}
              {` (${order.paymentStatus || 'Pending'})`}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.actions}>
        {key === 'placed' && (
          <TouchableOpacity
            style={[styles.button, styles.cancel]}
            disabled={cancelling}
            onPress={() => onCancel(order)}>
            {cancelling ? (
              <ActivityIndicator color="#D32F2F" />
            ) : (
              <Text style={styles.cancelText}>Cancel order</Text>
            )}
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.button} onPress={() => onReorder(order)}>
          <Icon name="refresh" size={18} color="#FFF" />
          <Text style={styles.buttonText}>Reorder</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const CancelSheet = ({order, busy, result, onConfirm, onClose}) => {
  const close = busy ? undefined : onClose;
  const done = result?.ok;
  return (
    <Modal
      visible={!!order}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => close?.()}>
      <View style={styles.overlay}>
        <Pressable style={styles.flex} onPress={close} />
        <View style={styles.popup}>
          <View style={styles.handle} />
          <View style={[styles.badge, done && styles.badgeDone]}>
            <Icon
              name={done ? 'check' : result ? 'alert' : 'close'}
              size={34}
              color={done ? '#16834A' : '#D32F2F'}
            />
          </View>
          <Text style={styles.popupTitle}>
            {done
              ? 'Order cancelled'
              : result
              ? 'Unable to cancel'
              : 'Cancel this order?'}
          </Text>
          <Text style={styles.popupText}>
            {result
              ? result.message
              : `Order #${order?.orderId} for ${money(order?.totalAmount)} will be cancelled. This can’t be undone.`}
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, !done && styles.secondary]}
              disabled={busy}
              onPress={onClose}>
              <Text style={done ? styles.buttonText : styles.body}>
                {done ? 'Done' : result ? 'Close' : 'Keep order'}
              </Text>
            </TouchableOpacity>
            {!result && (
              <TouchableOpacity
                style={[styles.button, styles.danger]}
                disabled={busy}
                onPress={onConfirm}>
                {busy ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.buttonText}>Yes, cancel</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const OrdersScreen = ({navigation}) => {
  const {addToCart, products} = useCart();
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('Active');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelResult, setCancelResult] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setError('');
      const config = await authConfig();
      if (!config) {
        setOrders([]);
        setError('Please login to view your orders.');
        return;
      }
      const {data} = await API.get('/orders/my', config);
      if (data.success) {
        setOrders(data.orders || []);
      } else {
        setError(data.message || 'Unable to load orders.');
      }
    } catch (err) {
      console.error('FETCH ORDERS ERROR:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Unable to load your orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload silently on focus; the full loader shows only the first time
  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const handleReorder = order => {
    const missing = [];
    let added = 0;
    (order.items || []).forEach(item => {
      const product = products.find(
        p => String(p.id) === String(item.productId),
      );
      if (!product || product.available === false) {
        missing.push(item.name || 'Product');
        return;
      }
      for (let i = 0; i < Number(item.quantity); i += 1) {
        addToCart(product.id);
        added += 1;
      }
    });

    if (!added) {
      Alert.alert('Unable to reorder', 'These products are not available now.');
      return;
    }
    Alert.alert(
      'Added to cart',
      missing.length
        ? `Not available: ${missing.join(', ')}`
        : 'All items from this order are in your cart.',
      [
        {text: 'Continue shopping', style: 'cancel'},
        {text: 'View cart', onPress: () => navigation.navigate('Cart')},
      ],
    );
  };

  const cancelOrder = async orderId => {
    const fail = message => setCancelResult({ok: false, message});
    try {
      setCancellingId(orderId);
      const config = await authConfig();
      if (!config) {
        fail('Please login again to cancel your order.');
        return;
      }
      const {data} = await API.patch(`/orders/${orderId}/cancel`, {}, config);
      if (!data.success) {
        fail(data.message || 'Please try again.');
        return;
      }
      setOrders(previous =>
        previous.map(o =>
          o.orderId === orderId ? {...o, orderStatus: 'cancelled'} : o,
        ),
      );
      setCancelResult({ok: true, message: 'You can find it under Past orders.'});
    } catch (err) {
                console.log('========== CANCEL ORDER DEBUG ==========');
                console.log('URL:', `/orders/${orderId}/cancel`);
                console.log('STATUS:', err.response?.status);
                console.log('RESPONSE:', JSON.stringify(err.response?.data, null, 2));
                console.log('MESSAGE:', err.message);
                console.log('========================================');

                fail(err.response?.data?.message || err.message || 'Please try again.');
                } finally {
                setCancellingId(null);
                }
  };

  const confirmCancel = order => {
    setCancelResult(null);
    setCancelTarget(order);
  };

  const visible = orders.filter(o => isPast(o) === (tab === 'Past'));

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.heading}>My Orders</Text>
        <View style={styles.tabs}>
          {TABS.map(name => (
            <TouchableOpacity
              key={name}
              style={[styles.tab, tab === name && styles.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{selected: tab === name}}
              onPress={() => setTab(name)}>
              <Text style={[styles.tabText, tab === name && styles.link]}>
                {name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.sheet}>
        {loading ? (
          <ActivityIndicator
            style={styles.flex}
            size="large"
            color={colors.primary}
          />
        ) : (
          <FlatList
            data={visible}
            keyExtractor={item => String(item.orderId)}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.primary]}
              />
            }
            renderItem={({item}) => (
              <OrderCard
                order={item}
                cancelling={cancellingId === item.orderId}
                onReorder={handleReorder}
                onCancel={confirmCancel}
              />
            )}
            ListHeaderComponent={
              error && visible.length ? (
                <Text style={styles.banner}>{error} Pull to retry.</Text>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Icon
                  name={error ? 'wifi-alert' : 'shopping-outline'}
                  size={56}
                  color={colors.primary}
                />
                <Text style={styles.title}>
                  {error || `No ${tab.toLowerCase()} orders`}
                </Text>
                <TouchableOpacity
                  style={[styles.button, styles.emptyButton]}
                  onPress={
                    error ? onRefresh : () => navigation.navigate('HomeTab')
                  }>
                  <Text style={styles.buttonText}>
                    {error ? 'Try again' : 'Shop fresh fruits'}
                  </Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}
      </View>

      <CancelSheet
        order={cancelTarget}
        busy={cancellingId !== null}
        result={cancelResult}
        onConfirm={() => cancelOrder(cancelTarget.orderId)}
        onClose={() => setCancelTarget(null)}
      />
    </SafeAreaView>
  );
};

const row = {flexDirection: 'row', alignItems: 'center'};

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.primary},
  header: {paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18},
  heading: {fontSize: 26, fontWeight: '800', color: '#FFF', marginBottom: 14},
  tabs: {...row, backgroundColor: '#00000026', borderRadius: 12, padding: 4},
  tab: {flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9},
  tabActive: {backgroundColor: '#FFF'},
  tabText: {color: '#FFF', fontWeight: '700'},
  sheet: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  list: {flexGrow: 1, padding: 16},
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  row,
  flex: {flex: 1},
  grow: {flex: 1, marginHorizontal: 12},
  title: {fontSize: 16, fontWeight: '800', color: '#222', textAlign: 'left'},
  muted: {fontSize: 12, color: '#777', marginTop: 3},
  body: {fontSize: 13, color: '#333', fontWeight: '600'},
  total: {fontSize: 17, fontWeight: '800', color: '#222'},
  track: {...row, gap: 6, marginTop: 16},
  step: {flex: 1},
  bar: {height: 4, borderRadius: 2, backgroundColor: '#E6E6E6'},
  barDone: {backgroundColor: colors.primary},
  stepDone: {color: '#222', fontWeight: '700'},
  summary: {
    ...row,
    borderTopWidth: 1,
    borderColor: '#EEE',
    marginTop: 14,
    paddingVertical: 12,
  },
  link: {color: colors.primary, fontWeight: '800', marginLeft: 8},
  line: {...row, justifyContent: 'space-between', marginBottom: 12},
  actions: {...row, gap: 10},
  button: {
    ...row,
    flex: 1,
    justifyContent: 'center',
    gap: 7,
    height: 44,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  buttonText: {color: '#FFF', fontWeight: '800'},
  cancel: {backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E8B4B4'},
  cancelText: {color: '#D32F2F', fontWeight: '700'},
  banner: {color: '#8A5A00', textAlign: 'center', marginBottom: 12},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14},
  emptyButton: {flex: 0, paddingHorizontal: 26},
  overlay: {flex: 1, backgroundColor: '#00000080'},
  popup: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 30,
    alignItems: 'center',
  },
  handle: {width: 44, height: 5, borderRadius: 3, backgroundColor: '#DDD'},
  badge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginTop: 20,
    backgroundColor: '#FDECEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDone: {backgroundColor: '#E7F5EC'},
  popupTitle: {fontSize: 20, fontWeight: '800', color: '#222', marginTop: 16},
  popupText: {
    color: '#666',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 22,
  },
  secondary: {backgroundColor: '#F1F1F1'},
  danger: {backgroundColor: '#D32F2F'},
});

export default OrdersScreen;