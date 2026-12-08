import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {useCart} from '../context/CartContext';
import colors from '../theme/colors';

const CartScreen = ({navigation}) => {
  const {cart, products, cartCount, cartTotal, addToCart, removeFromCart} =
    useCart();

  const cartItems = products.filter(item => (cart[item.id] || 0) > 0);

  const formatPrice = value => Number(value || 0).toFixed(2);

        const handleCheckout = () => {
        if (cartItems.length === 0) {
            Alert.alert('Empty Cart', 'Please add fruits before checkout.');
            return;
        }

        navigation.navigate('Checkout');
        };

  const renderItem = ({item}) => {
    const quantity = cart[item.id] || 0;
    const itemTotal = Number(item.price || 0) * quantity;

    return (
      <View style={styles.productCard}>
        {item.imageUrl ? (
          <Image
            source={{uri: item.imageUrl}}
            style={styles.productImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <MaterialCommunityIcons
              name="fruit-cherries"
              size={38}
              color={colors.primary}
            />
          </View>
        )}

        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.unitPrice}>₹{formatPrice(item.price)}</Text>

          <View style={styles.quantityRow}>
            <View style={styles.quantityControl}>
              <TouchableOpacity
                onPress={() => removeFromCart(item.id)}
                style={styles.quantityButton}>
                <MaterialCommunityIcons
                  name="minus"
                  size={17}
                  color={colors.primary}
                />
              </TouchableOpacity>
              <Text style={styles.quantityText}>{quantity}</Text>
              <TouchableOpacity
                onPress={() => addToCart(item.id)}
                style={styles.quantityButton}>
                <MaterialCommunityIcons
                  name="plus"
                  size={17}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.productRight}>
          <Text style={styles.itemTotal}>₹{formatPrice(itemTotal)}</Text>
          <TouchableOpacity
            onPress={() => {
              for (let i = 0; i < quantity; i++) {
                removeFromCart(item.id);
              }
            }}
            style={styles.removeButton}>
            <MaterialCommunityIcons
              name="delete-outline"
              size={21}
              color="#D9534F"
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>My Cart</Text>
            <Text style={styles.headerSubtitle}>
              Fresh fruits, ready for you
            </Text>
          </View>

          
        </View>

        {cartItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons
                name="cart-variant"
                size={65}
                color={colors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>Your cart is empty!</Text>
            <Text style={styles.emptySubtitle}>
              Looks like you haven't added any fruits yet. Explore our fresh
              collection.
            </Text>
            <TouchableOpacity
              style={styles.shopButton}
              onPress={() => navigation.navigate('HomeTab')}
              activeOpacity={0.85}>
              <Text style={styles.shopButtonText}>Start Shopping</Text>
              <MaterialCommunityIcons
                name="arrow-right"
                size={19}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <FlatList
              data={cartItems}
              keyExtractor={item => String(item.id)}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListHeaderComponent={
                <View style={styles.deliveryBanner}>
                  <MaterialCommunityIcons
                    name="truck-delivery-outline"
                    size={25}
                    color={colors.primary}
                  />
                  <View style={styles.deliveryInfo}>
                    <Text style={styles.deliveryTitle}>
                      Freshness delivered to your door
                    </Text>
                    <Text style={styles.deliverySubtitle}>
                      Your selected fruits are waiting!
                    </Text>
                  </View>
                </View>
              }
              ListFooterComponent={
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryHeading}>Price Details</Text>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Items ({cartCount})</Text>
                    <Text style={styles.summaryValue}>
                      ₹{formatPrice(cartTotal)}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery Charges</Text>
                    <Text style={styles.freeText}>To be calculated</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total Amount</Text>
                    <Text style={styles.totalAmount}>
                      ₹{formatPrice(cartTotal)}
                    </Text>
                  </View>
                  <Text style={styles.taxNote}>
                    Final payable amount may include delivery charges.
                  </Text>
                </View>
              }
            />

            {/* Bottom Checkout Section */}
            <View style={styles.bottomSection}>
              <View style={styles.bottomPrice}>
                <Text style={styles.bottomPriceLabel}>Total Amount</Text>
                <Text style={styles.bottomPriceValue}>
                  ₹{formatPrice(cartTotal)}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={handleCheckout}
                activeOpacity={0.85}>
                <Text style={styles.checkoutButtonText}>
                  Proceed to Checkout
                </Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={21}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#FFFFFF'},
  container: {flex: 1, backgroundColor: '#F6F8F5'},
  header: {backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 17, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EEEEEE'},
  headerTitle: {fontSize: 24, fontWeight: '900', color: '#222222'},
  headerSubtitle: {fontSize: 12, color: '#888888', marginTop: 4},
  cartIcon: {width: 46, height: 46, borderRadius: 14, backgroundColor: '#EFF7EF', alignItems: 'center', justifyContent: 'center'},
  cartBadge: {position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center'},
  cartBadgeText: {color: '#FFFFFF', fontSize: 10, fontWeight: '800'},
  listContent: {padding: 16, paddingBottom: 20},
  deliveryBanner: {backgroundColor: '#EDF6EB', borderRadius: 13, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 16},
  deliveryInfo: {marginLeft: 12, flex: 1},
  deliveryTitle: {color: '#294E2D', fontSize: 13, fontWeight: '800'},
  deliverySubtitle: {color: '#668067', fontSize: 11, marginTop: 3},
  productCard: {backgroundColor: '#FFFFFF', borderRadius: 15, padding: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center', elevation: 2, shadowColor: '#000000', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: {width: 0, height: 2}},
  productImage: {width: 82, height: 82, borderRadius: 12, backgroundColor: '#F3F3F3'},
  imagePlaceholder: {width: 82, height: 82, borderRadius: 12, backgroundColor: '#EFF6ED', alignItems: 'center', justifyContent: 'center'},
  productInfo: {flex: 1, marginLeft: 13},
  productName: {fontSize: 15, fontWeight: '800', color: '#242424'},
  unitPrice: {fontSize: 13, color: '#777777', marginTop: 5},
  quantityRow: {marginTop: 10},
  quantityControl: {flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 8, alignSelf: 'flex-start'},
  quantityButton: {paddingHorizontal: 9, paddingVertical: 5},
  quantityText: {minWidth: 23, textAlign: 'center', fontSize: 13, fontWeight: '800', color: '#222222'},
  productRight: {alignItems: 'flex-end', justifyContent: 'space-between', alignSelf: 'stretch', paddingVertical: 3, marginLeft: 5},
  itemTotal: {fontSize: 14, fontWeight: '900', color: '#222222'},
  removeButton: {padding: 5},
  summaryCard: {backgroundColor: '#FFFFFF', borderRadius: 15, padding: 17, marginTop: 7},
  summaryHeading: {fontSize: 16, fontWeight: '900', color: '#222222', marginBottom: 15},
  summaryRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13},
  summaryLabel: {fontSize: 13, color: '#777777'},
  summaryValue: {fontSize: 13, color: '#333333', fontWeight: '700'},
  freeText: {fontSize: 11, color: '#888888'},
  summaryDivider: {height: 1, backgroundColor: '#EEEEEE', marginVertical: 5},
  totalRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 9},
  totalLabel: {fontSize: 15, fontWeight: '800', color: '#222222'},
  totalAmount: {fontSize: 20, fontWeight: '900', color: colors.primary},
  taxNote: {fontSize: 10, color: '#999999', marginTop: 9},
  bottomSection: {backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingTop: 13, paddingBottom: 15, borderTopWidth: 1, borderTopColor: '#EEEEEE', elevation: 12},
  bottomPrice: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11},
  bottomPriceLabel: {fontSize: 13, color: '#777777', fontWeight: '600'},
  bottomPriceValue: {fontSize: 18, fontWeight: '900', color: '#222222'},
  checkoutButton: {backgroundColor: colors.primary, borderRadius: 12, height: 53, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  checkoutButtonText: {color: '#FFFFFF', fontSize: 15, fontWeight: '900', marginRight: 10},
  emptyContainer: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30},
  emptyIcon: {width: 125, height: 125, borderRadius: 65, backgroundColor: '#EAF4E8', alignItems: 'center', justifyContent: 'center'},
  emptyTitle: {fontSize: 21, fontWeight: '900', color: '#222222', marginTop: 22},
  emptySubtitle: {fontSize: 13, color: '#888888', textAlign: 'center', lineHeight: 21, marginTop: 9},
  shopButton: {backgroundColor: colors.primary, borderRadius: 11, paddingHorizontal: 23, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', marginTop: 23},
  shopButtonText: {color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginRight: 9},
});

export default CartScreen;