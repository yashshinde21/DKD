
import React, {useState} from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import {useWishlist} from '../context/WishlistContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {useCart} from '../context/CartContext';
import colors from '../theme/colors';

const ProductDetailsScreen = ({route, navigation}) => {
  const {product} = route.params;

  const {cart, addToCart} = useCart();
  const {
  isWishlisted,
  addToWishlist,
  removeFromWishlist,
} = useWishlist();

const wishlisted = isWishlisted(product.id);

const handleWishlistToggle = async () => {
  try {
    if (wishlisted) {
      await removeFromWishlist(product.id);
    } else {
      await addToWishlist(product.id);
    }
  } catch (error) {
    Alert.alert(
      'Wishlist',
      error.message || 'Unable to update wishlist.',
    );
  }
};

  const quantity = cart[product.id] || 0;

  const price = Number(product.price) || 0;
  const mrp = Number(product.mrp) || price;

  const discount =
    mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const available = product.available === true;

  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const totalPrice = price * selectedQuantity;

  // ADD TO CART
  const handleAddToCart = () => {
    if (!available) {
      Alert.alert('Unavailable', 'This fruit is currently unavailable.');
      return;
    }

    for (let i = 0; i < selectedQuantity; i++) {
      addToCart(product.id);
    }

    Alert.alert(
      'Added to Cart',
      `${selectedQuantity} ${product.name} added to your cart.`,
    );
  };

  // BULK ORDER ENQUIRY
  const handleBulkEnquiry = () => {
    navigation.navigate('BulkEnquiry', {
      product: product,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* PRODUCT IMAGE */}
        <View style={styles.imageContainer}>
          {product.imageUrl ? (
            <Image
              source={{uri: product.imageUrl}}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.emoji}>
              {product.emoji || '🍎'}
            </Text>
          )}

          {discount > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>
                {discount}% OFF
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.wishlistButton}
            activeOpacity={0.8}
            onPress={handleWishlistToggle}>
            <MaterialCommunityIcons
              name={wishlisted ? 'heart' : 'heart-outline'}
              size={25}
              color={wishlisted ? '#E53935' : '#555555'}
            />
          </TouchableOpacity>
        </View>

        {/* PRODUCT INFORMATION */}
        <View style={styles.detailsContainer}>
          <View style={styles.nameRow}>
            <View style={styles.nameContainer}>
              <Text style={styles.productName}>
                {product.name}
              </Text>

              <Text style={styles.category}>
                {product.category || 'Fresh Fruits'}
              </Text>
            </View>

            <View
              style={[
                styles.availabilityBadge,
                {
                  backgroundColor: available
                    ? '#E5F5E9'
                    : '#FCE8E8',
                },
              ]}>
              <Text
                style={{
                  color: available ? '#188038' : '#D93025',
                  fontSize: 11,
                  fontWeight: '800',
                }}>
                {available ? 'Available' : 'Out of Stock'}
              </Text>
            </View>
          </View>

          {/* PRICE */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>
              ₹{price}
            </Text>

            {mrp > price && (
              <Text style={styles.mrp}>
                ₹{mrp}
              </Text>
            )}

            <Text style={styles.unit}>
              / {product.unit || 'unit'}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* DESCRIPTION */}
          <Text style={styles.sectionTitle}>
            Product Description
          </Text>

          <Text style={styles.description}>
            {product.description || 'Fresh quality fruits from DKD Fruits.'}
          </Text>

          <View style={styles.divider} />

          {/* QUANTITY */}
          <Text style={styles.sectionTitle}>
            Select Quantity
          </Text>

          <View style={styles.quantityRow}>
            <View>
              <Text style={styles.quantityLabel}>
                Quantity
              </Text>

              <Text style={styles.quantityHint}>
                Price per {product.unit || 'unit'}
              </Text>
            </View>

            <View style={styles.quantityControl}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() =>
                  setSelectedQuantity(previous =>
                    Math.max(1, previous - 1),
                  )
                }>
                <MaterialCommunityIcons
                  name="minus"
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>

              <Text style={styles.quantityValue}>
                {selectedQuantity}
              </Text>

              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() =>
                  setSelectedQuantity(previous => previous + 1)
                }>
                <MaterialCommunityIcons
                  name="plus"
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* TOTAL PRICE */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              Total Price
            </Text>

            <Text style={styles.totalPrice}>
              ₹{totalPrice}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* CART INFORMATION */}
          <View style={styles.cartInfo}>
            <MaterialCommunityIcons
              name="cart-check"
              size={22}
              color={colors.primary}
            />

            <Text style={styles.cartInfoText}>
              Already in cart: {quantity}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* BULK ORDER BUTTON */}
          <TouchableOpacity
            style={styles.bulkOrderButton}
            activeOpacity={0.85}
            onPress={handleBulkEnquiry}>
            <MaterialCommunityIcons
              name="whatsapp"
              size={21}
              color="#FFFFFF"
            />

            <Text style={styles.bulkOrderButtonText}>
              Bulk Order / Wholesale Enquiry
            </Text>
          </TouchableOpacity>

          <Text style={styles.bulkOrderHint}>
            Need fruits in large quantities? Send us a wholesale enquiry.
          </Text>

          <View style={styles.divider} />

          {/* CUSTOMER REVIEWS */}
          <Text style={styles.sectionTitle}>
            Customer Reviews
          </Text>

          <View style={styles.reviewBox}>
            <MaterialCommunityIcons
              name="star-outline"
              size={32}
              color="#E5A000"
            />

            <Text style={styles.reviewTitle}>
              No reviews yet
            </Text>

            <Text style={styles.reviewText}>
              Customer ratings and feedback will appear here.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* BOTTOM ADD TO CART */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>
            Total Amount
          </Text>

          <Text style={styles.bottomPrice}>
            ₹{totalPrice}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.addButton,
            !available && styles.disabledButton,
          ]}
          disabled={!available}
          activeOpacity={0.85}
          onPress={handleAddToCart}>
          <MaterialCommunityIcons
            name="cart-plus"
            size={20}
            color="#FFFFFF"
          />

          <Text style={styles.addButtonText}>
            {available ? 'Add to Cart' : 'Unavailable'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingBottom: 20,
  },

  imageContainer: {
    height: 280,
    width: '100%',
    backgroundColor: colors.primaryLight,
    position: 'relative',
    overflow: 'hidden',
  },

  productImage: {
    width: '100%',
    height: '100%',
  },
  wishlistButton: {
  position: 'absolute',
  top: 16,
  right: 16,
  width: 44,
  height: 44,
  borderRadius: 22,
  backgroundColor: '#FFFFFF',
  alignItems: 'center',
  justifyContent: 'center',
  elevation: 5,
  zIndex: 10,
},

  emoji: {
    fontSize: 120,
  },

  discountBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },

  discountText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },

  detailsContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },

  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  nameContainer: {
    flex: 1,
    marginRight: 10,
  },

  productName: {
    fontSize: 23,
    fontWeight: '900',
    color: colors.black,
  },

  category: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 5,
  },

  availabilityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },

  price: {
    fontSize: 25,
    fontWeight: '900',
    color: colors.primary,
  },

  mrp: {
    fontSize: 15,
    color: colors.gray,
    textDecorationLine: 'line-through',
    marginLeft: 10,
  },

  unit: {
    fontSize: 13,
    color: colors.gray,
    marginLeft: 7,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 20,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.black,
    marginBottom: 12,
  },

  description: {
    fontSize: 14,
    color: colors.gray,
    lineHeight: 23,
  },

  quantityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  quantityLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.black,
  },

  quantityHint: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 4,
  },

  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    padding: 4,
  },

  quantityButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
  },

  quantityValue: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.black,
    paddingHorizontal: 16,
  },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
  },

  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.gray,
  },

  totalPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.primary,
  },

  cartInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  cartInfoText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.black,
    marginLeft: 10,
  },

  // BULK ORDER STYLES
  bulkOrderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: 12,
    gap: 10,
  },

  bulkOrderButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  bulkOrderHint: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 10,
  },

  reviewBox: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 22,
  },

  reviewTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.black,
    marginTop: 8,
  },

  reviewText: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 5,
  },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 10,
  },

  bottomLabel: {
    fontSize: 11,
    color: colors.gray,
  },

  bottomPrice: {
    fontSize: 21,
    fontWeight: '900',
    color: colors.black,
    marginTop: 2,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },

  disabledButton: {
    backgroundColor: '#999999',
  },

  addButtonText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});



export default ProductDetailsScreen;
