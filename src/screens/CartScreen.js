import React, {useState} from 'react';
import {
  View, Text, Image, TouchableOpacity, FlatList, StyleSheet,
  StatusBar, Modal, Pressable,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useCart} from '../context/CartContext';
import colors from '../theme/colors';

const money = value => `₹${Number(value || 0).toFixed(2)}`;

const CartScreen = ({navigation}) => {
  const {cart, products, cartCount, cartTotal, addToCart, removeFromCart} =
    useCart();
  const focused = useIsFocused();
  const [removeTarget, setRemoveTarget] = useState(null);

  const cartItems = products.filter(item => (cart[item.id] || 0) > 0);
  const hasItems = cartItems.length > 0;

  const confirmRemove = () => {
    const quantity = cart[removeTarget.id] || 0;
    for (let i = 0; i < quantity; i += 1) {
      removeFromCart(removeTarget.id);
    }
    setRemoveTarget(null);
  };

  const renderItem = ({item}) => {
    const quantity = cart[item.id] || 0;
    // Minus on the last unit asks before removing the product
    const decrease = () =>
      quantity > 1 ? removeFromCart(item.id) : setRemoveTarget(item);

    return (
      <View style={styles.card}>
        {item.imageUrl ? (
          <Image source={{uri: item.imageUrl}} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.center]}>
            <Icon name="fruit-cherries" size={36} color={colors.primary} />
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.row}>
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            <TouchableOpacity
              hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
              accessibilityLabel={`Remove ${item.name}`}
              onPress={() => setRemoveTarget(item)}>
              <Icon name="delete-outline" size={21} color="#999" />
            </TouchableOpacity>
          </View>
          <Text style={styles.muted}>{money(item.price)} each</Text>

          <View style={[styles.row, styles.cardBottom]}>
            <Text style={styles.price}>
              {money(Number(item.price || 0) * quantity)}
            </Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepButton}
                accessibilityLabel="Decrease quantity"
                onPress={decrease}>
                <Icon name="minus" size={17} color="#FFF" />
              </TouchableOpacity>
              <Text style={styles.quantity}>{quantity}</Text>
              <TouchableOpacity
                style={styles.stepButton}
                accessibilityLabel="Increase quantity"
                onPress={() => addToCart(item.id)}>
                <Icon name="plus" size={17} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const bill = (
    <View style={[styles.card, styles.bill]}>
      <Text style={styles.title}>Bill details</Text>
      <View style={styles.row}>
        <Text style={styles.muted}>Item total ({cartCount})</Text>
        <Text style={styles.body}>{money(cartTotal)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.muted}>Delivery charges</Text>
        <Text style={styles.muted}>To be calculated</Text>
      </View>
      <View style={[styles.row, styles.divider]}>
        <Text style={styles.body}>Total before delivery</Text>
        <Text style={styles.price}>{money(cartTotal)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {focused && (
        <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      )}
      <View style={styles.header}>
        <Text style={styles.heading}>My Cart</Text>
        <Text style={styles.subtitle}>
          {hasItems
            ? `${cartCount} ${cartCount === 1 ? 'item' : 'items'} added`
            : 'Fresh fruits, ready for you'}
        </Text>
      </View>

      <View style={styles.sheet}>
        {hasItems ? (
          <>
            <FlatList
              data={cartItems}
              extraData={cart}
              keyExtractor={item => String(item.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              ListFooterComponent={bill}
            />
            <View style={styles.footer}>
              <View style={styles.flex}>
                <Text style={styles.price}>{money(cartTotal)}</Text>
                <Text style={styles.muted}>Plus delivery</Text>
              </View>
              <TouchableOpacity
                style={[styles.button, styles.checkout]}
                onPress={() => navigation.navigate('Checkout')}>
                <Text style={styles.buttonText}>Proceed to checkout</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={[styles.flex, styles.center, styles.empty]}>
            <Icon name="cart-outline" size={70} color={colors.primary} />
            <Text style={styles.title}>Your cart is empty</Text>
            <TouchableOpacity
              style={[styles.button, styles.checkout]}
              onPress={() => navigation.navigate('HomeTab')}>
              <Text style={styles.buttonText}>Shop fresh fruits</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal
        visible={!!removeTarget}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setRemoveTarget(null)}>
        <View style={styles.overlay}>
          <Pressable style={styles.flex} onPress={() => setRemoveTarget(null)} />
          <View style={styles.popup}>
            <Icon name="delete-circle" size={64} color="#D32F2F" />
            <Text style={styles.title}>Remove item?</Text>
            <Text style={styles.muted}>
              {removeTarget?.name} will be removed from your cart.
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.button, styles.secondary]}
                onPress={() => setRemoveTarget(null)}>
                <Text style={styles.body}>Keep item</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.danger]}
                onPress={confirmRemove}>
                <Text style={styles.buttonText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const row = {flexDirection: 'row', alignItems: 'center'};

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.primary},
  header: {paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18},
  heading: {fontSize: 26, fontWeight: '800', color: '#FFF'},
  subtitle: {fontSize: 13, color: '#FFFFFFCC', marginTop: 3},
  sheet: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  list: {padding: 16},
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
  },
  image: {width: 88, height: 88, borderRadius: 14, backgroundColor: '#EFF6ED'},
  center: {alignItems: 'center', justifyContent: 'center'},
  info: {flex: 1, marginLeft: 12},
  row: {...row, justifyContent: 'space-between'},
  name: {flex: 1, fontSize: 15, fontWeight: '800', color: '#222'},
  muted: {fontSize: 12, color: '#777', marginTop: 3},
  body: {fontSize: 13, fontWeight: '700', color: '#333'},
  price: {fontSize: 17, fontWeight: '800', color: '#222'},
  title: {fontSize: 17, fontWeight: '800', color: '#222', marginVertical: 6},
  cardBottom: {marginTop: 12},
  stepper: {...row, backgroundColor: colors.primary, borderRadius: 9},
  stepButton: {paddingHorizontal: 10, paddingVertical: 8},
  quantity: {minWidth: 24, textAlign: 'center', color: '#FFF', fontWeight: '800'},
  bill: {flexDirection: 'column', padding: 16, gap: 8},
  divider: {borderTopWidth: 1, borderColor: '#EEE', paddingTop: 12},
  footer: {
    ...row,
    backgroundColor: colors.white,
    paddingHorizontal: 18,
    paddingVertical: 14,
    elevation: 12,
  },
  flex: {flex: 1},
  button: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkout: {backgroundColor: colors.primary, paddingHorizontal: 26},
  buttonText: {color: '#FFF', fontWeight: '800', fontSize: 14},
  empty: {gap: 14},
  overlay: {flex: 1, backgroundColor: '#00000080'},
  popup: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 30,
    alignItems: 'center',
  },
  actions: {...row, gap: 10, marginTop: 22},
  secondary: {flex: 1, backgroundColor: '#F1F1F1'},
  danger: {flex: 1, backgroundColor: '#D32F2F'},
});

export default CartScreen;