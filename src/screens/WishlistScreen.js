
import React, {useMemo} from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {SafeAreaView} from 'react-native-safe-area-context';

import {useCart} from '../context/CartContext';
import {useWishlist} from '../context/WishlistContext';
import colors from '../theme/colors';

const WishlistScreen = ({navigation}) => {
  const {products, loading: productsLoading, addToCart} = useCart();

  const {
    wishlist,
    loading: wishlistLoading,
    removeFromWishlist,
  } = useWishlist();

  // Get complete fruit details using saved product IDs.
  const wishlistProducts = useMemo(
    () =>
      wishlist
        .map(id => products.find(product => String(product.id) === String(id)))
        .filter(Boolean),
    [wishlist, products],
  );

  const handleRemove = async product => {
    try {
      await removeFromWishlist(product.id);
    } catch (error) {
      Alert.alert(
        'Unable to remove',
        error.response?.data?.message || error.message,
      );
    }
  };

  const handleAddToCart = async product => {
    if (product.available !== true) {
      Alert.alert('Unavailable', 'This fruit is currently unavailable.');
      return;
    }

    const success = await addToCart(product.id);

    if (success) {
      Alert.alert('Added to Cart', `${product.name} added to your cart.`);
    } else {
      Alert.alert('Unable to add', 'Please try again.');
    }
  };

  const isLoading = productsLoading || wishlistLoading;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Wishlist</Text>
          <Text style={styles.subtitle}>
            Your favourite fruits in one place
          </Text>
        </View>

        <View style={styles.countBadge}>
          <MaterialCommunityIcons
            name="heart"
            size={18}
            color="#E53935"
          />
          <Text style={styles.countText}>{wishlist.length}</Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.stateText}>Loading your wishlist...</Text>
        </View>
      ) : wishlist.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="heart-outline"
            size={72}
            color="#BDBDBD"
          />

          <Text style={styles.emptyTitle}>Your wishlist is empty</Text>

          <Text style={styles.emptyText}>
            Save your favourite fruits and find them here anytime.
          </Text>

          <TouchableOpacity
            style={styles.shopButton}
            onPress={() => navigation.navigate('HomeTab')}>
            <Text style={styles.shopButtonText}>Explore Fruits</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}>

          <Text style={styles.sectionTitle}>
            Saved Fruits ({wishlistProducts.length})
          </Text>

          {wishlistProducts.map(product => (
            <View key={product.id} style={styles.productCard}>
              <TouchableOpacity
                style={styles.imageContainer}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('ProductDetails', {product})
                }>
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
              </TouchableOpacity>

              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>
                  {product.name}
                </Text>

                <Text style={styles.category}>
                  {product.category || 'Fresh Fruits'}
                </Text>

                <View style={styles.priceRow}>
                  <Text style={styles.price}>
                    ₹{Number(product.price || 0)}
                  </Text>

                  {Number(product.mrp) > Number(product.price) && (
                    <Text style={styles.mrp}>
                      ₹{Number(product.mrp)}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.addButton}
                  activeOpacity={0.85}
                  onPress={() => handleAddToCart(product)}>
                  <MaterialCommunityIcons
                    name="cart-plus"
                    size={16}
                    color="#FFFFFF"
                  />
                  <Text style={styles.addButtonText}>Add to Cart</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => handleRemove(product)}
                activeOpacity={0.8}>
                <MaterialCommunityIcons
                  name="heart"
                  size={23}
                  color="#E53935"
                />
              </TouchableOpacity>
            </View>
          ))}

        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  title: {
    fontSize: 23,
    fontWeight: '900',
    color: '#222222',
  },

  subtitle: {
    fontSize: 12,
    color: '#777777',
    marginTop: 4,
  },

  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 5,
  },

  countText: {
    color: '#E53935',
    fontWeight: '800',
  },

  listContent: {
    padding: 16,
    paddingBottom: 30,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#333333',
    marginBottom: 14,
  },

  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    elevation: 2,
  },

  imageContainer: {
    width: 88,
    height: 88,
    borderRadius: 12,
    backgroundColor: '#F2F7F1',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  productImage: {
    width: '100%',
    height: '100%',
  },

  emoji: {
    fontSize: 38,
  },

  productInfo: {
    flex: 1,
    marginLeft: 12,
  },

  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#222222',
  },

  category: {
    fontSize: 11,
    color: '#888888',
    marginTop: 3,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 7,
  },

  price: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.primary,
  },

  mrp: {
    fontSize: 12,
    color: '#999999',
    textDecorationLine: 'line-through',
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    marginTop: 9,
    gap: 5,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  removeButton: {
    padding: 7,
    alignSelf: 'flex-start',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  stateText: {
    color: '#777777',
    marginTop: 12,
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#333333',
    marginTop: 16,
  },

  emptyText: {
    fontSize: 13,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  shopButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  shopButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

export default WishlistScreen;
