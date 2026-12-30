
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Modal,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import {useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import RazorpayCheckout from 'react-native-razorpay';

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

const CheckoutScreen = ({navigation, route}) => {
  const isFocused = useIsFocused();

const isBulkCheckout = route.params?.mode === 'bulk';
const enquiryId = route.params?.enquiryId;

const [bulkEnquiry, setBulkEnquiry] = useState(null);
const [bulkLoading, setBulkLoading] = useState(false);

  const {cart, products, cartCount, cartTotal, clearCart} = useCart();

  const [customer, setCustomer] = useState({});
  const [addresses, setAddresses] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const [popup, setPopup] = useState(null);


const cartItems = products.filter(item => (cart[item.id] || 0) > 0);

const bulkItems = bulkEnquiry?.quotation?.items || [];

const checkoutItems = isBulkCheckout ? bulkItems : cartItems;

const checkoutCount = isBulkCheckout
  ? bulkItems.length
  : cartCount;

const checkoutTotal = isBulkCheckout
  ? Number(bulkEnquiry?.quotation?.grandTotal || 0)
  : cartTotal;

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


useEffect(() => {
  const loadBulkQuotation = async () => {
    try {
      setBulkLoading(true);

      const token = await AsyncStorage.getItem('dkd_token');

      if (!token) {
        throw new Error('Your session expired. Please log in again.');
      }

      const response = await API.get('/bulk-enquiries/my-enquiries', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const enquiry = (response.data.enquiries || []).find(
        item => item.id === enquiryId,
      );

      if (!enquiry) {
        throw new Error('Bulk enquiry not found.');
      }

      if (enquiry.status !== 'quotation_sent' || !enquiry.quotation) {
        throw new Error('This enquiry does not have an active quotation.');
      }

      setBulkEnquiry(enquiry);
    } catch (error) {
      console.log(
        'BULK CHECKOUT ERROR:',
        error.response?.data || error.message,
      );

      setBulkEnquiry(null);
      showError(
        'Quotation unavailable',
        error.response?.data?.message || error.message,
      );
    } finally {
      setBulkLoading(false);
    }
  };

  if (isFocused && isBulkCheckout && enquiryId) {
    loadBulkQuotation();
  }
}, [isFocused, isBulkCheckout, enquiryId]);


  const showError = (title, message) => {
    setPopup({
      success: false,
      title,
      message,
      button: 'OK',
    });
  };

const showOrderSuccess = (orderId, total, method) => {
  if (!isBulkCheckout) {
    clearCart();
  }

  setPopup({
    success: true,
    title: 'Order placed!',
    message:
      `Order #${orderId}\n` +
      `${money(total)}\n` +
      (method === 'COD'
        ? 'Payment: Cash on Delivery'
        : 'Payment: Online Payment - Successful'),
    button: 'Continue shopping',
  });
};



const getCheckoutDetails = async () => {
  if (isBulkCheckout) {
    if (!bulkEnquiry?.quotation?.items?.length) {
      throw new Error('Bulk quotation items are unavailable.');
    }
  } else if (!cartItems.length) {
    throw new Error('Your cart is empty.');
  }

  if (!address) {
    setSheetVisible(true);
    return null;
  }

  const fullAddress = addressLine(address);

  if (!fullAddress.trim()) {
    throw new Error('Please update your delivery address.');
  }

  const token = await AsyncStorage.getItem('dkd_token');

  if (!token) {
    throw new Error('Your session expired. Please log in again.');
  }

  return {
    token,
    enquiryId: isBulkCheckout ? enquiryId : null,
    items: isBulkCheckout
      ? []
      : cartItems.map(item => ({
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
  };
};



  // Existing Cash on Delivery flow.

const placeCODOrder = async (token, items, shippingAddress) => {
  const endpoint = isBulkCheckout
    ? '/orders/bulk/cod'
    : '/orders';

  const requestBody = isBulkCheckout
    ? {
        enquiryId,
        shippingAddress,
      }
    : {
        items,
        shippingAddress,
        paymentMethod: 'COD',
      };

  const {data} = await API.post(
    endpoint,
    requestBody,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!data?.success || !data.orderId) {
    throw new Error(
      data?.message || 'Unable to place your order.',
    );
  }

  showOrderSuccess(
    data.orderId,
    data.order?.totalAmount ?? checkoutTotal,
    'COD',
  );
};


  // Razorpay online payment flow.
  const placeOnlineOrder = async (token, items, shippingAddress) => {
    // Step 1: Ask backend to create a Razorpay order.
    const {data: paymentOrder} = await API.post(
      '/orders/razorpay/create',
      {
        items,
        shippingAddress,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (
      !paymentOrder?.success ||
      !paymentOrder?.razorpayOrderId ||
      !paymentOrder?.keyId
    ) {
      throw new Error(
        paymentOrder?.message || 'Unable to start Razorpay payment.',
      );
    }

    // Step 2: Open Razorpay checkout.
    const razorpayResponse = await RazorpayCheckout.open({
      key: paymentOrder.keyId,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency || 'INR',
      name: 'DKD Fruits',
      description: 'Fresh fruits order',
      order_id: paymentOrder.razorpayOrderId,

      prefill: {
        name: paymentOrder.customerName || customer.name || '',
        email: paymentOrder.customerEmail || '',
        contact: paymentOrder.customerPhone || customer.phone || '',
      },

      theme: {
        color: colors.primary,
      },
    });

    if (
      !razorpayResponse?.razorpay_payment_id ||
      !razorpayResponse?.razorpay_order_id ||
      !razorpayResponse?.razorpay_signature
    ) {
      throw new Error('Razorpay returned incomplete payment details.');
    }

    // Step 3: Verify payment on our backend.
    const {data: verification} = await API.post(
      '/orders/razorpay/verify',
      {
        razorpay_order_id: razorpayResponse.razorpay_order_id,
        razorpay_payment_id: razorpayResponse.razorpay_payment_id,
        razorpay_signature: razorpayResponse.razorpay_signature,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!verification?.success || !verification?.orderId) {
      throw new Error(
        verification?.message ||
          'Payment verification was not successful.',
      );
    }

    // Step 4: Clear cart only after backend verification.
    showOrderSuccess(
      verification.orderId,
      verification.order?.totalAmount ?? cartTotal,
      'RAZORPAY',
    );
  };

  const handlePlaceOrder = async () => {
if (
  placingOrder ||
  (isBulkCheckout ? !bulkEnquiry : !cartItems.length)
) {
  return;
}

    try {
      setPlacingOrder(true);

      const checkout = await getCheckoutDetails();

      if (!checkout) {
        return;
      }

const {token, items, shippingAddress} = checkout;

      if (paymentMethod === 'COD') {
        await placeCODOrder(token, items, shippingAddress);
      } else {
        await placeOnlineOrder(token, items, shippingAddress);
      }
    } catch (error) {
      console.error(
        'CHECKOUT ERROR:',
        error.response?.data || error.message,
      );

      const message =
        error.response?.data?.message ||
        error.description ||
        error.message ||
        'Please try again.';

      if (
        error.code === 0 ||
        /payment cancelled|payment cancelled by user/i.test(message)
      ) {
        showError(
          'Payment cancelled',
          'Your payment was not completed. Your cart is still available.',
        );
      } else if (error.response && paymentMethod === 'RAZORPAY') {
        showError(
          'Payment confirmation issue',
          `${message}\n\nIf money was deducted, please do not retry immediately. Contact support with your payment details.`,
        );
      } else {
        showError(
          paymentMethod === 'COD' ? 'Order failed' : 'Payment failed',
          message,
        );
      }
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

const disabled =
  placingOrder ||
  addressLoading ||
  (isBulkCheckout
    ? bulkLoading || !bulkEnquiry
    : !cartItems.length);
  return (
    <SafeAreaView
      style={styles.screen}
      edges={['top', 'left', 'right']}>

      {isFocused && (
        <StatusBar
          backgroundColor={colors.primary}
          barStyle="light-content"
        />
      )}

      {/* Header */}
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

          {/* Delivery address */}
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>Deliver to</Text>

              {!addressLoading && (
                <TouchableOpacity
                  onPress={() => setSheetVisible(true)}>
                  <Text style={styles.link}>
                    {address ? 'Change' : 'Add'}
                  </Text>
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

                <Text style={styles.muted}>
                  {addressLine(address)}
                </Text>

                <Text style={styles.muted}>
                  {[customer.name, customer.phone]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            ) : (
              <Text style={styles.muted}>
                Add an address to receive your order.
              </Text>
            )}
          </View>

          {/* Payment selection */}
          <View style={styles.card}>
            <Text style={styles.title}>
              Select payment method
            </Text>

            {/* Cash on Delivery */}
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={placingOrder}
              style={[
                styles.paymentOption,
                paymentMethod === 'COD' && styles.paymentSelected,
              ]}
              onPress={() => setPaymentMethod('COD')}>

              <Icon
                name="cash-multiple"
                size={29}
                color={colors.primary}
              />

              <View style={styles.paymentInfo}>
                <Text style={styles.body}>
                  Cash on Delivery
                </Text>

                <Text style={styles.muted}>
                  Pay when your order is delivered.
                </Text>
              </View>

              <Icon
                name={
                  paymentMethod === 'COD'
                    ? 'radiobox-marked'
                    : 'radiobox-blank'
                }
                size={23}
                color={colors.primary}
              />
            </TouchableOpacity>

            {/* Razorpay */}
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={placingOrder}
              style={[
                styles.paymentOption,
                paymentMethod === 'RAZORPAY' &&
                  styles.paymentSelected,
              ]}
              onPress={() => setPaymentMethod('RAZORPAY')}>

              <Icon
                name="credit-card-outline"
                size={29}
                color={colors.primary}
              />

              <View style={styles.paymentInfo}>
                <Text style={styles.body}>
                  Online Payment
                </Text>

                <Text style={styles.muted}>
                  Pay securely using Razorpay.
                </Text>
              </View>

              <Icon
                name={
                  paymentMethod === 'RAZORPAY'
                    ? 'radiobox-marked'
                    : 'radiobox-blank'
                }
                size={23}
                color={colors.primary}
              />
            </TouchableOpacity>

            <View style={styles.secureNote}>
              <Icon
                name="shield-check"
                size={17}
                color="#16834A"
              />
              <Text style={styles.secureText}>
                Secure online payment powered by Razorpay.
              </Text>
            </View>
          </View>


{/* Order summary */}
<View style={styles.card}>
  <Text style={styles.title}>
    {isBulkCheckout ? 'Bulk quotation summary' : `Order summary (${cartCount})`}
  </Text>

  {checkoutItems.map((item, index) => (
    <View
      key={isBulkCheckout ? `${item.fruitName}-${index}` : String(item.id)}
      style={styles.row}>
      <View style={styles.flex}>
        <Text style={styles.body}>
          {isBulkCheckout ? item.fruitName : item.name}
        </Text>

        <Text style={styles.muted}>
          {isBulkCheckout
            ? `${item.quantity} ${item.unit} × ${money(item.unitPrice)}`
            : `${cart[item.id]} × ${money(item.price)}`}
        </Text>
      </View>

      <Text style={styles.body}>
        {money(
          isBulkCheckout
            ? item.itemTotal
            : Number(item.price || 0) * cart[item.id],
        )}
      </Text>
    </View>
  ))}

  <View style={[styles.row, styles.divider]}>
    <Text style={styles.muted}>Subtotal</Text>
    <Text style={styles.muted}>
      {money(
        isBulkCheckout
          ? bulkEnquiry?.quotation?.subtotal
          : cartTotal,
      )}
    </Text>
  </View>

  <View style={styles.row}>
    <Text style={styles.muted}>Delivery charges</Text>
    <Text style={styles.muted}>
      {isBulkCheckout
        ? money(bulkEnquiry?.quotation?.deliveryCharge)
        : 'To be calculated'}
    </Text>
  </View>

  <View style={styles.row}>
    <Text style={styles.body}>Grand Total</Text>
    <Text style={styles.total}>
      {money(checkoutTotal)}
    </Text>
  </View>
</View>

        </ScrollView>

        {/* Bottom checkout bar */}
        <View style={styles.footer}>
          <View style={styles.flex}>
            <Text style={styles.total}>
              {money(checkoutTotal)}
            </Text>

            <Text style={styles.muted}>
              {isBulkCheckout
                ? 'Quotation total including delivery'
                : 'Plus delivery'}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              disabled && styles.disabled,
            ]}
            disabled={disabled}
            onPress={handlePlaceOrder}>

            {placingOrder ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>
                {bulkLoading
                  ? 'Loading quotation...'
                  : !address
                    ? 'Add address'
                    : paymentMethod === 'COD'
                      ? 'Place order'
                      : 'Pay now'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Success and error popup */}
      <Modal
        visible={!!popup}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closePopup}>

        <View style={styles.overlay}>
          <View style={styles.popup}>
            <Icon
              name={
                popup?.success
                  ? 'check-circle'
                  : 'alert-circle'
              }
              size={70}
              color={
                popup?.success
                  ? '#16834A'
                  : '#D32F2F'
              }
            />

            <Text style={styles.title}>
              {popup?.title}
            </Text>

            <Text style={[styles.muted, styles.centerText]}>
              {popup?.message}
            </Text>

            <TouchableOpacity
              style={[styles.button, styles.popupButton]}
              onPress={closePopup}>

              <Text style={styles.buttonText}>
                {popup?.button}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Address bottom sheet */}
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
  screen: {
    flex: 1,
    backgroundColor: colors.primary,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
  },

  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFF',
  },

  sheet: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },

  content: {
    padding: 16,
  },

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

  flex: {
    flex: 1,
  },

  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 13,
    padding: 13,
    gap: 12,
  },

  paymentSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F3F8F2',
  },

  paymentInfo: {
    flex: 1,
    gap: 3,
  },

  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
  },

  secureText: {
    fontSize: 11,
    color: '#16834A',
  },

  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#222',
    marginVertical: 3,
  },

  body: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
  },

  muted: {
    fontSize: 12,
    color: '#777',
    marginTop: 3,
    lineHeight: 18,
  },

  link: {
    color: colors.primary,
    fontWeight: '800',
  },

  total: {
    fontSize: 18,
    fontWeight: '800',
    color: '#222',
  },

  divider: {
    borderTopWidth: 1,
    borderColor: '#EEE',
    paddingTop: 12,
  },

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

  buttonText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 15,
  },

  disabled: {
    opacity: 0.5,
  },

  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: '#00000080',
  },

  popup: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },

  centerText: {
    textAlign: 'center',
  },

  popupButton: {
    alignSelf: 'stretch',
    marginTop: 22,
  },
});

export default CheckoutScreen;
