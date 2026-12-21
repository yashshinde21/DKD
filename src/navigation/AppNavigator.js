import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  View,
  StyleSheet,
} from 'react-native';
import ProductDetailsScreen from '../screens/ProductDetailsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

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

import {useCart} from '../context/CartContext';
import {useWishlist} from '../context/WishlistContext';
import API from '../data/api';
import colors from '../theme/colors';

const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef();
const Tab = createBottomTabNavigator();


// Main bottom navigation.
const MainTabs = ({route}) => {
  // Cart count comes from the shared cart (provided in App.js).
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
          options={{tabBarLabel: 'My Orders'}}
        />
        <Tab.Screen
          name="Wishlist"
          component={WishlistScreen}
          options={{
            tabBarLabel: 'Wishlist',
            tabBarBadge: wishlistCount > 0 ? wishlistCount : undefined,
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
            tabBarBadge: cartCount > 0 ? cartCount : undefined,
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
    const goTo = (name, params) => {
      if (navigationRef.isReady()) {
        navigationRef.reset({index: 0, routes: [{name, params}]});
      }
    };

    // Runs in the background AFTER the app is already on screen.
    const validateSession = async token => {
      try {
        const authHeader = {headers: {Authorization: `Bearer ${token}`}};

        // Profile + cart load in parallel. (The wishlist provider already
        // loads the wishlist by itself, so it is not fetched twice.)
        const [meResponse] = await Promise.all([
          API.get('/auth/customer/me', authHeader),
          refreshCart(),
        ]);

        const profile = meResponse.data?.user;

        if (meResponse.data?.success && profile) {
          await AsyncStorage.multiSet([
            [
              'dkd_user',
              JSON.stringify({
                email: profile.email,
                isProfileComplete: true,
                profile,
              }),
            ],
            ['dkd_mode', profile.mode || 'Retail'],
          ]);
        }
      } catch (error) {
        const status = error.response?.status;

        if (status === 401 || status === 403) {
          await AsyncStorage.multiRemove(['dkd_token', 'dkd_user', 'dkd_mode']);
          goTo('Login');
        } else if (status === 404) {
          const savedUserString = await AsyncStorage.getItem('dkd_user');
          const savedUser = savedUserString
            ? JSON.parse(savedUserString)
            : null;

          goTo('Register', {
            email: savedUser?.email || '',
            mode: savedUser?.profile?.mode || 'Retail',
            token,
            user: savedUser,
          });
        }
        // Network / server errors: keep using the cached profile silently.
      }
    };

    const checkLogin = async () => {
      try {
        // One storage read for everything.
        const stored = await AsyncStorage.multiGet(['dkd_token', 'dkd_user']);
        const token = stored[0][1];
        const savedUser = stored[1][1] ? JSON.parse(stored[1][1]) : null;

        if (!token) {
          setInitialRoute('Login');
          return;
        }

        if (savedUser?.profile) {
          // Open the app immediately from the saved profile,
          // then verify the session in the background.
          setInitialParams({
            name: savedUser.profile.name,
            email: savedUser.email,
            mode: savedUser.profile.mode || 'Retail',
            profile: savedUser.profile,
          });
          setInitialRoute('Home');
          validateSession(token);
          return;
        }

        // First launch after login without a cached profile:
        // we have to ask the server before choosing a screen.
        const response = await API.get('/auth/customer/me', {
          headers: {Authorization: `Bearer ${token}`},
        });

        const profile = response.data?.user;

        if (response.data?.success && profile) {
          await AsyncStorage.multiSet([
            [
              'dkd_user',
              JSON.stringify({
                email: profile.email,
                isProfileComplete: true,
                profile,
              }),
            ],
            ['dkd_mode', profile.mode || 'Retail'],
          ]);

          setInitialParams({
            name: profile.name,
            email: profile.email,
            mode: profile.mode || 'Retail',
            profile,
          });
          setInitialRoute('Home');
          refreshCart();
        } else {
          setInitialRoute('Login');
        }
      } catch (error) {
        const status = error.response?.status;

        if (status === 404) {
          const token = await AsyncStorage.getItem('dkd_token');
          setInitialParams({email: '', mode: 'Retail', token});
          setInitialRoute('Register');
          return;
        }

        if (status === 401 || status === 403) {
          await AsyncStorage.multiRemove(['dkd_token', 'dkd_user', 'dkd_mode']);
        }

        setInitialRoute('Login');
      }
    };

    checkLogin();
 }, [refreshCart]);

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
            options={{headerShown: false}}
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
              initialRoute === 'Register' ? initialParams : {}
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
              initialRoute === 'Home' ? initialParams : {}
            }
            options={{
              headerShown: false,
              gestureEnabled: false,
            }}
          />

          <Stack.Screen
            name="BulkEnquiry"
            component={BulkEnquiryScreen}
            options={{headerShown: false}}
          />

          {/* Full-screen search page (opens above the tab bar) */}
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