import React, {useCallback, useEffect, useState} from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  StatusBar, ActivityIndicator, Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import API from '../data/api';
import colors from '../theme/colors';
import {useCart} from '../context/CartContext';
import AddressBottomSheet from '../components/AddressBottomSheet';
import {
  loadAddressState,
  syncAddressStateWithServer,
} from '../utils/addressHelpers';

const money = value => `₹${Number(value || 0).toFixed(2)}`;

const addressLine = a =>
  a.fullAddress ||
  [a.house, a.area, a.landmark, a.city, a.state, a.pincode]
    .filter(Boolean)
    .join(', ');

const CheckoutScreen = ({navigation}) => {
  const isFocused = useIsFocused();
  const {cart, products, cartCount, cartTotal, clearCart} = useCart();

  const [customer, setCustomer] = useState({});
  const [addresses, setAddresses] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [popup, setPopup] = useState(null);

  const cartItems = products.filter(item => (cart[item.id] || 0) > 0);
  const address = addresses.find(a => a.id === selectedId) || null;

  const applyAddresses = (list, id) => {
    setAddresses(list);
    setSelectedId(id);
  };

  const loadCustomer = async () => {
    try {
      const raw = await AsyncStorage.getItem('dkd_user');
      if (raw) {
        const user = JSON.parse(raw);
        setCustomer(user.profile || user);
      }
    } catch (error) {
      console.log('CHECKOUT CUSTOMER ERROR:', error.message);
    }
  };

  const refreshAddresses = useCallback(async () => {
    try {
      setAddressLoading(true);
      const local = await loadAddressState();
      applyAddresses(local.addresses, local.selectedId);
      const synced = await syncAddressStateWithServer();
      if (synced) {
        applyAddresses(synced.addresses, synced.selectedId);
      }
    } catch (error) {
      console.log('CHECKOUT ADDRESS ERROR:', error.message);
    } finally {
      setAddressLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      loadCustomer();
      refreshAddresses();
    }
  }, [isFocused, refreshAddresses]);

  const showError = (title, message) =>
    setPopup({title, message, button: 'OK'});

  const handlePlaceOrder = async () => {
    if (placingOrder || !cartItems.length) {
      return;
    }
    if (!address) {
      setSheetVisible(true);
      return;
    }
    const fullAddress = addressLine(address);
    if (!fullAddress.trim()) {
      showError('Invalid address', 'Please update your delivery address.');
      return;
    }

    try {
      setPlacingOrder(true);
      const token = await AsyncStorage.getItem('dkd_token');
      if (!token) {
        showError('Login required', 'Your session expired. Please log in again.');
        return;
      }

      const {data} = await API.post(
        '/orders',
        {
          items: cartItems.map(item => ({
            productId: String(item.id),
            quantity: cart[item.id],
          })),
          shippingAddress: {
            id: address.id,
            label: address.label || 'Delivery Address',
            house: address.house || '',
            landmark: address.landmark || '',
            fullAddress,
          },
          paymentMethod: 'COD',
        },
        {headers: {Authorization: `Bearer ${token}`}},
      );

      if (!data?.success) {
        throw new Error(data?.message || 'Unable to place your order.');
      }

      // Clear cart only after the order is created
      clearCart();
      setPopup({
        success: true,
        title: 'Order placed!',
        message: `Order #${data.orderId}\n${money(
          data.order?.totalAmount,
        )} to pay by Cash on Delivery`,
        button: 'Continue shopping',
      });
    } catch (error) {
      console.error('PLACE ORDER ERROR:', error.response?.data || error.message);
      showError(
        'Order failed',
        error.response?.data?.message || error.message || 'Please try again.',
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  const closePopup = () => {
    const done = popup?.success;
    setPopup(null);
    if (done) {
      navigation.goBack();
    }
  };

  const disabled = placingOrder || addressLoading || !cartItems.length;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {isFocused && (
        <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      )}
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={25} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.heading}>Checkout</Text>
      </View>

      <View style={styles.sheet}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>Deliver to</Text>
              {!addressLoading && (
                <TouchableOpacity onPress={() => setSheetVisible(true)}>
                  <Text style={styles.link}>{address ? 'Change' : 'Add'}</Text>
                </TouchableOpacity>
              )}
            </View>
            {addressLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : address ? (
              <View>
                <Text style={styles.body}>
                  {address.label || 'Delivery Address'}
                </Text>
                <Text style={styles.muted}>{addressLine(address)}</Text>
                <Text style={styles.muted}>
                  {[customer.name, customer.phone].filter(Boolean).join(', ')}
                </Text>
              </View>
            ) : (
              <Text style={styles.muted}>
                Add an address to receive your order.
              </Text>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Payment</Text>
            <View style={styles.row}>
              <Icon name="cash-multiple" size={26} color={colors.primary} />
              <View style={styles.info}>
                <Text style={styles.body}>Cash on Delivery</Text>
                <Text style={styles.muted}>Online payment coming soon</Text>
              </View>
              <Icon name="check-circle" size={22} color={colors.primary} />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Order summary ({cartCount})</Text>
            {cartItems.map(item => (
              <View key={String(item.id)} style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.body}>{item.name}</Text>
                  <Text style={styles.muted}>
                    {cart[item.id]} × {money(item.price)}
                  </Text>
                </View>
                <Text style={styles.body}>
                  {money(Number(item.price || 0) * cart[item.id])}
                </Text>
              </View>
            ))}
            <View style={[styles.row, styles.divider]}>
              <Text style={styles.muted}>Delivery charges</Text>
              <Text style={styles.muted}>To be calculated</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.body}>Total before delivery</Text>
              <Text style={styles.total}>{money(cartTotal)}</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.flex}>
            <Text style={styles.total}>{money(cartTotal)}</Text>
            <Text style={styles.muted}>Plus delivery</Text>
          </View>
          <TouchableOpacity
            style={[styles.button, disabled && styles.disabled]}
            disabled={disabled}
            onPress={handlePlaceOrder}>
            {placingOrder ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>
                {address ? 'Place order' : 'Add address'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={!!popup}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closePopup}>
        <View style={styles.overlay}>
          <View style={styles.popup}>
            <Icon
              name={popup?.success ? 'check-circle' : 'alert-circle'}
              size={70}
              color={popup?.success ? '#16834A' : '#D32F2F'}
            />
            <Text style={styles.title}>{popup?.title}</Text>
            <Text style={[styles.muted, styles.centerText]}>
              {popup?.message}
            </Text>
            <TouchableOpacity
              style={[styles.button, styles.popupButton]}
              onPress={closePopup}>
              <Text style={styles.buttonText}>{popup?.button}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <AddressBottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        addresses={addresses}
        selectedId={selectedId}
        onChange={applyAddresses}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.primary},
  header: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18},
  heading: {fontSize: 23, fontWeight: '800', color: '#FFF'},
  sheet: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  content: {padding: 16},
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flex: {flex: 1},
  info: {flex: 1, marginLeft: 12},
  title: {fontSize: 16, fontWeight: '800', color: '#222', marginVertical: 3},
  body: {fontSize: 13, fontWeight: '700', color: '#333'},
  muted: {fontSize: 12, color: '#777', marginTop: 3, lineHeight: 18},
  link: {color: colors.primary, fontWeight: '800'},
  total: {fontSize: 18, fontWeight: '800', color: '#222'},
  divider: {borderTopWidth: 1, borderColor: '#EEE', paddingTop: 12},
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: 18,
    paddingVertical: 14,
    elevation: 12,
  },
  button: {
    height: 50,
    minWidth: 170,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {color: '#FFF', fontWeight: '800', fontSize: 15},
  disabled: {opacity: 0.5},
  overlay: {flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000080'},
  popup: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
  centerText: {textAlign: 'center'},
  popupButton: {alignSelf: 'stretch', marginTop: 22},
});

export default CheckoutScreen;