
import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';

import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// Screens
import ProductDetailsScreen from '../screens/ProductDetailsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import BulkEnquiryScreen from '../screens/BulkEnquiryScreen';
import LoginScreen from '../screens/LoginScreen';
import OTPScreen from '../screens/OTPScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import OrdersScreen from '../screens/OrdersScreen';
import WishlistScreen from '../screens/WishlistScreen';

// Contexts and services
import {useCart} from '../context/CartContext';
import {useWishlist} from '../context/WishlistContext';
import API from '../data/api';
import colors from '../theme/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navigationRef = createNavigationContainerRef();

// Temporary screen
const ComingSoonScreen = ({route}) => (
  <View style={styles.placeholderContainer}>
    <Text style={styles.placeholderTitle}>
      {route.name === 'OrderAgain' ? 'Order Again' : route.name}
    </Text>

    <Text style={styles.placeholderText}>
      This section is coming soon.
    </Text>
  </View>
);

// Main bottom navigation
const MainTabs = ({route}) => {
  const {cartCount} = useCart();
  const {wishlistCount} = useWishlist();

  const icons = {
    HomeTab: 'home-variant',
    OrderAgain: 'history',
    Wishlist: 'heart-outline',
    Cart: 'shopping-outline',
    Profile: 'account-circle-outline',
  };

  return (
    <Tab.Navigator
      screenOptions={({route: tabRoute}) => ({
        headerShown: false,

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#777777',

        tabBarStyle: {
          height: 65,
          paddingTop: 6,
          paddingBottom: 6,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#EEEEEE',
          elevation: 10,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },

        tabBarIcon: ({color, focused}) => (
          <MaterialCommunityIcons
            name={icons[tabRoute.name]}
            size={focused ? 26 : 23}
            color={color}
          />
        ),
      })}>

      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        initialParams={route.params || {}}
        options={{
          tabBarLabel: 'Home',
        }}
      />

      <Tab.Screen
        name="OrderAgain"
        component={OrdersScreen}
        options={{
          tabBarLabel: 'My Orders',
        }}
      />

      <Tab.Screen
        name="Wishlist"
        component={WishlistScreen}
        options={{
          tabBarLabel: 'Wishlist',
          tabBarBadge:
            wishlistCount > 0 ? wishlistCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#E53935',
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: '800',
          },
        }}
      />

      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          tabBarLabel: 'Cart',
          tabBarBadge:
            cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.primary,
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: '800',
          },
        }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
        }}
      />

    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const [initialRoute, setInitialRoute] = useState(null);
  const [initialParams, setInitialParams] = useState({});

  const {refreshCart} = useCart();

  useEffect(() => {
    let isMounted = true;

    // Safely navigate after the NavigationContainer is ready.
    const goTo = (name, params = {}) => {
      if (isMounted && navigationRef.isReady()) {
        navigationRef.reset({
          index: 0,
          routes: [{name, params}],
        });
      }
    };

    // Load cart separately.
    // A cart error must never log the customer out.
    const loadCart = async () => {
      try {
        await refreshCart();
      } catch (error) {
        console.log(
          'CART REFRESH ERROR:',
          error.response?.data || error.message,
        );
      }
    };

    // Validate the saved login token in the background.
    const validateSession = async token => {

console.log('VALIDATION CHECK:', {
  refreshCart: typeof refreshCart,
  multiSet: typeof AsyncStorage.multiSet,
  setItem: typeof AsyncStorage.setItem,
  APIGet: typeof API.get,
});

      try {
        const response = await API.get('/auth/customer/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const profile = response.data?.user;

        if (response.data?.success && profile) {
          // Save refreshed token if backend provides one.
          if (response.data.token) {
            await AsyncStorage.setItem(
              'dkd_token',
              response.data.token,
            );
          }

          const user = {
            email: profile.email,
            isProfileComplete: true,
            profile,
          };

          await AsyncStorage.setItem('dkd_user', JSON.stringify(user));

          await AsyncStorage.setItem(
            'dkd_mode',
            profile.mode || 'Retail',
          );

          console.log('SESSION VALIDATED SUCCESSFULLY');
        }
} catch (error) {
  console.log('SESSION VALIDATION FULL ERROR:', error);
  console.log('SESSION VALIDATION MESSAGE:', error?.message);
  console.log('SESSION VALIDATION STACK:', error?.stack);
  console.log('SESSION VALIDATION STATUS:', error?.response?.status);

  const status = error.response?.status;

        console.log(
          'SESSION VALIDATION ERROR:',
          error.response?.data || error.message,
        );

        // Clear session only when authentication is rejected.
        if (status === 401) {
        await AsyncStorage.removeItem('dkd_token');
        await AsyncStorage.removeItem('dkd_user');
        await AsyncStorage.removeItem('dkd_mode');

          if (isMounted) {
            goTo('Login');
          }

          return;
        }

        // Profile not found: allow customer to complete profile.
        if (status === 404) {
          const savedUserString =
            await AsyncStorage.getItem('dkd_user');

          const savedUser = savedUserString
            ? JSON.parse(savedUserString)
            : null;

          if (isMounted) {
            goTo('Register', {
              email: savedUser?.email || '',
              mode: savedUser?.profile?.mode || 'Retail',
              token,
              user: savedUser,
            });
          }
        }

        // Network/server errors:
        // Keep the existing saved session.
      }
    };

    // Check saved login when the app starts.
    const checkLogin = async () => {
      try {
console.log('STEP 1: Checking AsyncStorage');
console.log('multiGet:', typeof AsyncStorage.multiGet);
console.log('getItem:', typeof AsyncStorage.getItem);
console.log('API GET:', typeof API.get);

const token = await AsyncStorage.getItem('dkd_token');

const savedUserString = await AsyncStorage.getItem('dkd_user');

const savedUser = savedUserString
  ? JSON.parse(savedUserString)
  : null;

console.log('TOKEN EXISTS:', !!token);
console.log('SAVED USER EXISTS:', !!savedUser);
console.log('PROFILE EXISTS:', !!savedUser?.profile);

        // No saved token means customer needs to log in.
        if (!token) {
          if (isMounted) {
            setInitialRoute('Login');
          }
          return;
        }

        // If a saved profile exists, open Home immediately.
        if (savedUser?.profile) {
          if (isMounted) {
            setInitialParams({
              name: savedUser.profile.name,
              email: savedUser.email,
              mode: savedUser.profile.mode || 'Retail',
              profile: savedUser.profile,
            });

            setInitialRoute('Home');
          }

          // Validate session and refresh cart in background.
          validateSession(token);
          loadCart();

          return;
        }

        // Token exists but cached profile is missing.
        // Try the backend before choosing the initial screen.
        let response = null;

        for (let attempt = 1; attempt <= 3; attempt += 1) {
          try {
            response = await API.get('/auth/customer/me', {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });

            break;
          } catch (requestError) {
            const status = requestError.response?.status;

            // Do not retry actual authentication or profile errors.
            if (status || attempt === 3) {
              throw requestError;
            }

            // Retry network errors and Render cold starts.
            await new Promise(resolve =>
              setTimeout(resolve, 2000),
            );
          }
        }

        const profile = response?.data?.user;

        if (response?.data?.success && profile) {
          // Store the refreshed token.
          if (response.data.token) {
            await AsyncStorage.setItem(
              'dkd_token',
              response.data.token,
            );
          }

          const user = {
            email: profile.email,
            isProfileComplete: true,
            profile,
          };

          await AsyncStorage.setItem('dkd_user', JSON.stringify(user));

          await AsyncStorage.setItem(
            'dkd_mode',
            profile.mode || 'Retail',
          );

          if (isMounted) {
            setInitialParams({
              name: profile.name,
              email: profile.email,
              mode: profile.mode || 'Retail',
              profile,
            });

            setInitialRoute('Home');
          }

          loadCart();
        }
      } catch (error) {
        const status = error.response?.status;

console.log('AUTO LOGIN ERROR:', error);
console.log('ERROR MESSAGE:', error.message);
console.log('ERROR STACK:', error.stack);

        // Invalid or expired token.
        if (status === 401) {
        await AsyncStorage.removeItem('dkd_token');
        await AsyncStorage.removeItem('dkd_user');
        await AsyncStorage.removeItem('dkd_mode');

          if (isMounted) {
            setInitialRoute('Login');
          }

          return;
        }

        // Customer profile not found.
        if (status === 404) {
          const token = await AsyncStorage.getItem('dkd_token');

          const savedUserString =
            await AsyncStorage.getItem('dkd_user');

          const savedUser = savedUserString
            ? JSON.parse(savedUserString)
            : null;

          if (isMounted) {
            setInitialParams({
              email: savedUser?.email || '',
              mode: savedUser?.profile?.mode || 'Retail',
              token,
              user: savedUser,
            });

            setInitialRoute('Register');
          }

          return;
        }

        // Network/server error:
        // Use saved customer information if available.
        const savedUserString =
          await AsyncStorage.getItem('dkd_user');

        const cachedUser = savedUserString
          ? JSON.parse(savedUserString)
          : null;

        if (isMounted) {
          if (cachedUser?.profile) {
            setInitialParams({
              name: cachedUser.profile.name,
              email: cachedUser.email,
              mode: cachedUser.profile.mode || 'Retail',
              profile: cachedUser.profile,
            });

            setInitialRoute('Home');
            loadCart();
          } else {
            // Keep the saved token.
            // Do not delete it for a network/server error.
            setInitialParams({
              token: await AsyncStorage.getItem('dkd_token'),
              email: cachedUser?.email || '',
              mode: cachedUser?.profile?.mode || 'Retail',
            });

            setInitialRoute('Login');
          }
        }
      }
    };

    checkLogin();

    return () => {
      isMounted = false;
    };
  }, [refreshCart]);

  // Loading screen while checking saved login.
  if (!initialRoute) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.primary,
            },

            headerTintColor: colors.white,

            headerTitleStyle: {
              fontWeight: '800',
            },

            contentStyle: {
              backgroundColor: colors.background,
            },
          }}>

          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{
              headerShown: false,
            }}
          />

          <Stack.Screen
            name="OTP"
            component={OTPScreen}
            options={{
              title: 'Verify Email',
              headerBackVisible: false,
              gestureEnabled: false,
            }}
          />

          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            initialParams={
              initialRoute === 'Register'
                ? initialParams
                : {}
            }
            options={{
              title: 'Complete Profile',
              headerBackVisible: false,
              gestureEnabled: false,
            }}
          />

          <Stack.Screen
            name="Home"
            component={MainTabs}
            initialParams={
              initialRoute === 'Home'
                ? initialParams
                : {}
            }
            options={{
              headerShown: false,
              gestureEnabled: false,
            }}
          />

          <Stack.Screen
            name="BulkEnquiry"
            component={BulkEnquiryScreen}
            options={{
              headerShown: false,
            }}
          />

          <Stack.Screen
            name="Search"
            component={SearchScreen}
            options={{
              headerShown: false,
              animation: 'fade',
            }}
          />

          <Stack.Screen
            name="ProductDetails"
            component={ProductDetailsScreen}
            options={{
              title: 'Product Details',
              headerShown: true,
              animation: 'slide_from_right',
            }}
          />

          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          />

        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },

  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  placeholderTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#222222',
  },

  placeholderText: {
    fontSize: 14,
    color: '#777777',
    marginTop: 8,
  },
});

export default AppNavigator;
