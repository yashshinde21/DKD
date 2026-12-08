
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import API from '../data/api';

import colors from '../theme/colors';
import {useCart} from '../context/CartContext';
import AddressBottomSheet from '../components/AddressBottomSheet';
import {
  loadAddressState,
  syncAddressStateWithServer,
} from '../utils/addressHelpers';

const CheckoutScreen = ({navigation}) => {
  const isFocused = useIsFocused();

    const {
    cart,
    products,
    cartCount,
    cartTotal,
    clearCart,
    } = useCart();

  const [customer, setCustomer] = useState({});
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState('COD');

  const [placingOrder, setPlacingOrder] = useState(false);

  const cartItems = products.filter(item => (cart[item.id] || 0) > 0);

  const selectedAddress =
    addresses.find(item => item.id === selectedAddressId) || null;

  const formatPrice = value => Number(value || 0).toFixed(2);

  const loadCustomer = async () => {
    try {
      const userRaw = await AsyncStorage.getItem('dkd_user');

      if (userRaw) {
        const user = JSON.parse(userRaw);
        setCustomer(user.profile || user);
      }
    } catch (error) {
      console.log('CHECKOUT CUSTOMER ERROR:', error.message);
    }
  };

  const refreshAddresses = useCallback(async () => {
    try {
      setAddressLoading(true);

      const localState = await loadAddressState();

      setAddresses(localState.addresses);
      setSelectedAddressId(localState.selectedId);

      const synced = await syncAddressStateWithServer();

      if (synced) {
        setAddresses(synced.addresses);
        setSelectedAddressId(synced.selectedId);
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

  const handleAddressChange = (updatedAddresses, updatedSelectedId) => {
    setAddresses(updatedAddresses);
    setSelectedAddressId(updatedSelectedId);
  };


const handlePlaceOrder = async () => {
  if (placingOrder) {
    return;
  }

  if (cartItems.length === 0) {
    Alert.alert('Empty Cart', 'Please add fruits before placing an order.');
    return;
  }

  if (!selectedAddress) {
    Alert.alert(
      'Delivery Address Required',
      'Please add or select a delivery address.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Add Address',
          onPress: () => setAddressSheetVisible(true),
        },
      ],
    );
    return;
  }

  if (paymentMethod !== 'COD') {
    Alert.alert(
      'Online Payment',
      'Online payment is not available yet.',
    );
    return;
  }

  try {
    setPlacingOrder(true);

    const token = await AsyncStorage.getItem('dkd_token');

    if (!token) {
      Alert.alert(
        'Login Required',
        'Your session has expired. Please log in again.',
      );
      return;
    }

    const fullAddress =
      selectedAddress.fullAddress ||
      [
        selectedAddress.house,
        selectedAddress.area,
        selectedAddress.landmark,
        selectedAddress.city,
        selectedAddress.state,
        selectedAddress.pincode,
      ]
        .filter(Boolean)
        .join(', ');

    if (!fullAddress.trim()) {
      Alert.alert(
        'Invalid Address',
        'Please update your delivery address.',
      );
      return;
    }

    const orderItems = cartItems.map(item => ({
      productId: String(item.id),
      quantity: cart[item.id],
    }));

    const shippingAddress = {
      id: selectedAddress.id,
      label: selectedAddress.label || 'Delivery Address',
      house: selectedAddress.house || '',
      landmark: selectedAddress.landmark || '',
      fullAddress,
    };

    const response = await API.post(
      '/orders',
      {
        items: orderItems,
        shippingAddress,
        paymentMethod: 'COD',
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.data?.success) {
      throw new Error(
        response.data?.message || 'Unable to place your order.',
      );
    }

    const orderId = response.data.orderId;
    const finalAmount = response.data.order?.totalAmount;

    // Clear cart only after successful order creation.
    clearCart();

    Alert.alert(
      'Order Placed Successfully!',
      `Your order has been placed.\n\nOrder ID: ${orderId}\nTotal: ₹${Number(
        finalAmount || 0,
      ).toFixed(2)}\n\nPayment Method: Cash on Delivery`,
      [
        {
          text: 'Continue Shopping',
          onPress: () => navigation.goBack(),
        },
      ],
    );
  } catch (error) {
    console.error(
      'PLACE ORDER ERROR:',
      error.response?.data || error.message,
    );

    Alert.alert(
      'Order Failed',
      error.response?.data?.message ||
        error.message ||
        'Something went wrong. Please try again.',
    );
  } finally {
    setPlacingOrder(false);
  }
};


  const renderSectionTitle = (icon, title, subtitle) => (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionIcon}>
        <MaterialCommunityIcons
          name={icon}
          size={21}
          color={colors.primary}
        />
      </View>

      <View style={{flex: 1}}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}>
            <MaterialCommunityIcons
              name="arrow-left"
              size={23}
              color="#222222"
            />
          </TouchableOpacity>

          <View style={{flex: 1}}>
            <Text style={styles.headerTitle}>Checkout</Text>
            <Text style={styles.headerSubtitle}>
              Complete your order
            </Text>
          </View>

          <MaterialCommunityIcons
            name="shield-check-outline"
            size={25}
            color={colors.primary}
          />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>

          {/* Delivery Address */}
          <View style={styles.sectionCard}>
            {renderSectionTitle(
              'map-marker-outline',
              'Delivery Address',
              'Where should we deliver your fresh fruits?',
            )}

            {addressLoading ? (
              <ActivityIndicator
                color={colors.primary}
                style={{marginVertical: 22}}
              />
            ) : selectedAddress ? (
              <TouchableOpacity
                style={styles.addressCard}
                activeOpacity={0.85}
                onPress={() => setAddressSheetVisible(true)}>

                <View style={styles.addressTopRow}>
                  <View style={styles.addressLabelRow}>
                    <MaterialCommunityIcons
                      name="map-marker"
                      size={19}
                      color={colors.primary}
                    />
                    <Text style={styles.addressLabel}>
                      {selectedAddress.label || 'Delivery Address'}
                    </Text>
                  </View>

                  <View style={styles.selectedBadge}>
                    <MaterialCommunityIcons
                      name="check-circle"
                      size={15}
                      color={colors.primary}
                    />
                    <Text style={styles.selectedText}>Selected</Text>
                  </View>
                </View>

                <Text style={styles.customerName}>
                  {customer.name || 'Customer'}
                </Text>

                <Text style={styles.addressText}>
                  {selectedAddress.fullAddress ||
                    selectedAddress.house ||
                    'Address details unavailable'}
                </Text>

                {!!customer.phone && (
                  <View style={styles.phoneRow}>
                    <MaterialCommunityIcons
                      name="phone-outline"
                      size={15}
                      color="#777777"
                    />
                    <Text style={styles.phoneText}>{customer.phone}</Text>
                  </View>
                )}

                <View style={styles.changeAddressRow}>
                  <Text style={styles.changeAddressText}>
                    Change delivery address
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={19}
                    color={colors.primary}
                  />
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.addAddressCard}
                onPress={() => setAddressSheetVisible(true)}>
                <MaterialCommunityIcons
                  name="plus-circle-outline"
                  size={25}
                  color={colors.primary}
                />
                <View style={{flex: 1, marginLeft: 12}}>
                  <Text style={styles.addAddressTitle}>
                    Add Delivery Address
                  </Text>
                  <Text style={styles.addAddressSubtitle}>
                    Add an address to receive your order
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={21}
                  color={colors.primary}
                />
              </TouchableOpacity>
            )}

            {!addressLoading && (
              <TouchableOpacity
                style={styles.addAnotherAddress}
                onPress={() => setAddressSheetVisible(true)}>
                <MaterialCommunityIcons
                  name="plus"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.addAnotherAddressText}>
                  Add or manage addresses
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Customer Details */}
          <View style={styles.sectionCard}>
            {renderSectionTitle(
              'account-outline',
              'Customer Details',
              'Your registered information',
            )}

            <View style={styles.customerRow}>
              <Text style={styles.customerLabel}>Name</Text>
              <Text style={styles.customerValue}>
                {customer.name || 'Not available'}
              </Text>
            </View>

            <View style={styles.customerRow}>
              <Text style={styles.customerLabel}>Phone</Text>
              <Text style={styles.customerValue}>
                {customer.phone || 'Not available'}
              </Text>
            </View>

            <View style={styles.customerRow}>
              <Text style={styles.customerLabel}>Email</Text>
              <Text style={styles.customerValue}>
                {customer.email || 'Not available'}
              </Text>
            </View>
          </View>

          {/* Payment Method */}
          <View style={styles.sectionCard}>
            {renderSectionTitle(
              'credit-card-outline',
              'Payment Method',
              'Choose how you want to pay',
            )}

            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'COD' && styles.paymentOptionSelected,
              ]}
              onPress={() => setPaymentMethod('COD')}
              activeOpacity={0.85}>

              <View style={styles.paymentIcon}>
                <MaterialCommunityIcons
                  name="cash-multiple"
                  size={24}
                  color={colors.primary}
                />
              </View>

              <View style={{flex: 1}}>
                <Text style={styles.paymentTitle}>
                  Cash on Delivery
                </Text>
                <Text style={styles.paymentSubtitle}>
                  Pay when your order arrives
                </Text>
              </View>

              <MaterialCommunityIcons
                name={
                  paymentMethod === 'COD'
                    ? 'radiobox-marked'
                    : 'radiobox-blank'
                }
                size={23}
                color={colors.primary}
              />
            </TouchableOpacity>

            <View style={[styles.paymentOption, styles.disabledPayment]}>
              <View style={styles.paymentIcon}>
                <MaterialCommunityIcons
                  name="cellphone-check"
                  size={24}
                  color="#999999"
                />
              </View>

              <View style={{flex: 1}}>
                <Text style={[styles.paymentTitle, {color: '#999999'}]}>
                  Online Payment
                </Text>
                <Text style={styles.paymentSubtitle}>
                  UPI, Cards and Net Banking
                </Text>
                <Text style={styles.comingSoon}>Coming soon</Text>
              </View>

              <MaterialCommunityIcons
                name="lock-outline"
                size={20}
                color="#AAAAAA"
              />
            </View>
          </View>

          {/* Order Summary */}
          <View style={styles.sectionCard}>
            {renderSectionTitle(
              'receipt-text-outline',
              'Order Summary',
              `${cartCount} item${cartCount !== 1 ? 's' : ''} in your cart`,
            )}

            {cartItems.map(item => {
              const quantity = cart[item.id] || 0;

              return (
                <View key={String(item.id)} style={styles.orderItem}>
                  <View style={{flex: 1}}>
                    <Text style={styles.orderItemName}>{item.name}</Text>
                    <Text style={styles.orderItemQuantity}>
                      Qty: {quantity} × ₹{formatPrice(item.price)}
                    </Text>
                  </View>

                  <Text style={styles.orderItemPrice}>
                    ₹{formatPrice(Number(item.price || 0) * quantity)}
                  </Text>
                </View>
              );
            })}

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Item Total</Text>
              <Text style={styles.summaryValue}>
                ₹{formatPrice(cartTotal)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Charges</Text>
              <Text style={styles.deliveryPending}>
                To be calculated
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalAmount}>
                ₹{formatPrice(cartTotal)}
              </Text>
            </View>

            <Text style={styles.deliveryNote}>
              Delivery charges will be confirmed before order completion.
            </Text>
          </View>

          <View style={styles.secureNote}>
            <MaterialCommunityIcons
              name="shield-check"
              size={18}
              color={colors.primary}
            />
            <Text style={styles.secureText}>
              Your order details are handled securely.
            </Text>
          </View>
        </ScrollView>

        {/* Bottom Place Order */}
        <View style={styles.bottomSection}>
          <View style={styles.bottomTotal}>
            <Text style={styles.bottomTotalLabel}>Total Amount</Text>
            <Text style={styles.bottomTotalValue}>
              ₹{formatPrice(cartTotal)}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.placeOrderButton,
              (placingOrder || cartItems.length === 0) &&
                styles.disabledButton,
            ]}
            onPress={handlePlaceOrder}
            disabled={placingOrder || cartItems.length === 0}
            activeOpacity={0.85}>

            {placingOrder ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.placeOrderText}>Place Order</Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={21}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <AddressBottomSheet
        visible={addressSheetVisible}
        onClose={() => setAddressSheetVisible(false)}
        addresses={addresses}
        selectedId={selectedAddressId}
        onChange={handleAddressChange}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#F6F8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F3F5F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: '#222222',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#888888',
    marginTop: 3,
  },
  scrollContent: {
    padding: 15,
    paddingBottom: 25,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    shadowOffset: {width: 0, height: 2},
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EDF6EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#222222',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#888888',
    marginTop: 3,
  },
  addressCard: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    padding: 13,
    backgroundColor: '#FBFEFA',
  },
  addressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: '#333333',
    marginLeft: 5,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 4,
  },
  customerName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#222222',
    marginBottom: 5,
  },
  addressText: {
    fontSize: 12,
    lineHeight: 19,
    color: '#666666',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
  },
  phoneText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 6,
  },
  changeAddressRow: {
    borderTopWidth: 1,
    borderTopColor: '#E9EEE7',
    marginTop: 13,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  changeAddressText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  addAddressCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  addAddressTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#333333',
  },
  addAddressSubtitle: {
    fontSize: 11,
    color: '#888888',
    marginTop: 4,
  },
  addAnotherAddress: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 13,
  },
  addAnotherAddressText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '800',
    marginLeft: 5,
  },
  customerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F1',
  },
  customerLabel: {
    fontSize: 12,
    color: '#888888',
  },
  customerValue: {
    fontSize: 12,
    color: '#333333',
    fontWeight: '700',
    flexShrink: 1,
    marginLeft: 12,
    textAlign: 'right',
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9EDE7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  paymentOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F6FBF4',
  },
  disabledPayment: {
    opacity: 0.7,
    backgroundColor: '#FAFAFA',
  },
  paymentIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#EDF6EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  paymentTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#333333',
  },
  paymentSubtitle: {
    fontSize: 10,
    color: '#888888',
    marginTop: 4,
  },
  comingSoon: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '800',
    marginTop: 4,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  orderItemName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#333333',
  },
  orderItemQuantity: {
    fontSize: 11,
    color: '#888888',
    marginTop: 4,
  },
  orderItemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#333333',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 7,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#777777',
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333333',
  },
  deliveryPending: {
    fontSize: 11,
    color: '#888888',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#222222',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.primary,
  },
  deliveryNote: {
    fontSize: 10,
    color: '#999999',
    marginTop: 9,
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5,
  },
  secureText: {
    fontSize: 11,
    color: '#777777',
    marginLeft: 6,
  },
  bottomSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingTop: 12,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    elevation: 12,
  },
  bottomTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  bottomTotalLabel: {
    fontSize: 12,
    color: '#777777',
    fontWeight: '700',
  },
  bottomTotalValue: {
    fontSize: 19,
    fontWeight: '900',
    color: '#222222',
  },
  placeOrderButton: {
    height: 53,
    backgroundColor: colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  placeOrderText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '900',
    marginRight: 10,
  },
});

export default CheckoutScreen;
