import React, {useMemo, useState} from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  Modal,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';

import {useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useCart} from '../context/CartContext';
import {useWishlist} from '../context/WishlistContext';
import colors from '../theme/colors';

const money = value => `₹${Number(value || 0).toFixed(2)}`;

const WishlistScreen = ({navigation}) => {
  const {products, loading: productsLoading, addToCart} = useCart();

  const {
    wishlist,
    loading: wishlistLoading,
    removeFromWishlist,
  } = useWishlist();

  const focused = useIsFocused();

  const [removeTarget, setRemoveTarget] = useState(null);

  const wishlistProducts = useMemo(
    () =>
      wishlist
        .map(id =>
          products.find(product => String(product.id) === String(id)),
        )
        .filter(Boolean),
    [wishlist, products],
  );

  const isLoading = productsLoading || wishlistLoading;

  const handleRemove = async () => {
    if (!removeTarget) {
      return;
    }

    try {
      await removeFromWishlist(removeTarget.id);
      setRemoveTarget(null);
    } catch (error) {
      setRemoveTarget(null);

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

    try {
      const success = await addToCart(product.id);

      if (success) {
        Alert.alert(
          'Added to Cart',
          `${product.name} added to your cart.`,
        );
      } else {
        Alert.alert('Unable to add', 'Please try again.');
      }
    } catch (error) {
      Alert.alert(
        'Unable to add',
        error.response?.data?.message || error.message,
      );
    }
  };

  const renderItem = ({item}) => (
    <View style={styles.card}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          navigation.navigate('ProductDetails', {product: item})
        }>
        {item.imageUrl ? (
          <Image source={{uri: item.imageUrl}} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.center]}>
            <Icon name="fruit-cherries" size={36} color={colors.primary} />
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.info}>
        <View style={styles.row}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>

          <TouchableOpacity
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
            accessibilityLabel={`Remove ${item.name} from wishlist`}
            onPress={() => setRemoveTarget(item)}>
            <Icon name="heart" size={22} color="#E53935" />
          </TouchableOpacity>
        </View>

        <Text style={styles.muted}>
          {item.category || 'Fresh Fruits'}
        </Text>

        <View style={[styles.row, styles.cardBottom]}>
          <View>
            <Text style={styles.price}>{money(item.price)}</Text>

            {Number(item.mrp) > Number(item.price) && (
              <Text style={styles.mrp}>{money(item.mrp)}</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.addButton}
            activeOpacity={0.85}
            onPress={() => handleAddToCart(item)}>
            <Icon name="cart-plus" size={17} color="#FFF" />
            <Text style={styles.buttonText}>Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={styles.screen}
      edges={['top', 'left', 'right']}>

      {focused && (
        <StatusBar
          backgroundColor={colors.primary}
          barStyle="light-content"
        />
      )}

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.heading}>My Wishlist</Text>

        <Text style={styles.subtitle}>
          {wishlist.length > 0
            ? `${wishlist.length} ${
                wishlist.length === 1 ? 'favourite fruit' : 'favourite fruits'
              } saved`
            : 'Your favourite fruits, all in one place'}
        </Text>
      </View>

      {/* WHITE CONTENT SHEET */}
      <View style={styles.sheet}>
        {isLoading ? (
          <View style={[styles.flex, styles.center]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.muted}>Loading your wishlist...</Text>
          </View>
        ) : wishlistProducts.length > 0 ? (
          <FlatList
            data={wishlistProducts}
            keyExtractor={item => String(item.id)}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            ListHeaderComponent={
              <Text style={styles.sectionTitle}>
                Saved Fruits ({wishlistProducts.length})
              </Text>
            }
          />
        ) : (
          <View style={[styles.flex, styles.center, styles.empty]}>
            <Icon name="heart-outline" size={72} color={colors.primary} />

            <Text style={styles.title}>Your wishlist is empty</Text>

            <Text style={styles.muted}>
              Save your favourite fruits and find them here anytime.
            </Text>

            <TouchableOpacity
              style={styles.shopButton}
              onPress={() => navigation.navigate('HomeTab')}>
              <Text style={styles.buttonText}>Explore Fruits</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* REMOVE CONFIRMATION */}
      <Modal
        visible={!!removeTarget}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setRemoveTarget(null)}>

        <View style={styles.overlay}>
          <Pressable
            style={styles.flex}
            onPress={() => setRemoveTarget(null)}
          />

          <View style={styles.popup}>
            <Icon name="heart-remove" size={64} color="#D32F2F" />

            <Text style={styles.title}>Remove from wishlist?</Text>

            <Text style={styles.muted}>
              {removeTarget?.name} will be removed from your wishlist.
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.button, styles.secondary]}
                onPress={() => setRemoveTarget(null)}>
                <Text style={styles.body}>Keep item</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.danger]}
                onPress={handleRemove}>
                <Text style={styles.buttonText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const row = {
  flexDirection: 'row',
  alignItems: 'center',
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.primary,
  },

  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 18,
  },

  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFF',
  },

  subtitle: {
    fontSize: 13,
    color: '#FFFFFFCC',
    marginTop: 3,
  },

  sheet: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },

  list: {
    padding: 16,
    paddingBottom: 30,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#333',
    marginBottom: 14,
  },

  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
  },

  image: {
    width: 88,
    height: 88,
    borderRadius: 14,
    backgroundColor: '#EFF6ED',
  },

  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  info: {
    flex: 1,
    marginLeft: 12,
  },

  row: {
    ...row,
    justifyContent: 'space-between',
  },

  name: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: '#222',
    marginRight: 8,
  },

  muted: {
    fontSize: 12,
    color: '#777',
    marginTop: 5,
    textAlign: 'center',
  },

  price: {
    fontSize: 17,
    fontWeight: '800',
    color: '#222',
  },

  mrp: {
    fontSize: 11,
    color: '#999',
    textDecorationLine: 'line-through',
    marginTop: 2,
  },

  cardBottom: {
    marginTop: 12,
  },

  addButton: {
    ...row,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 9,
    gap: 5,
  },

  buttonText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 12,
  },

  flex: {
    flex: 1,
  },

  empty: {
    paddingHorizontal: 30,
    gap: 12,
  },

  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#222',
    marginVertical: 6,
    textAlign: 'center',
  },

  shopButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 10,
  },

  overlay: {
    flex: 1,
    backgroundColor: '#00000080',
  },

  popup: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 30,
    alignItems: 'center',
  },

  actions: {
    ...row,
    gap: 10,
    marginTop: 22,
  },

  button: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  body: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
  },

  secondary: {
    backgroundColor: '#F1F1F1',
  },

  danger: {
    backgroundColor: '#D32F2F',
  },
});

export default WishlistScreen;