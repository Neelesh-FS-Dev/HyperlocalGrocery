/**
 * Customer navigation: a Stack wrapping a Drawer wrapping the bottom Tabs.
 * (Demonstrates Stack + Drawer + Bottom Tabs working together.)
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import {
  CustomerStackParamList,
  CustomerDrawerParamList,
  CustomerTabsParamList,
} from './types';
import { colors } from '../constants/colors';
import { useCartStore } from '../store/cartStore';

import { HomeScreen } from '../screens/customer/HomeScreen';
import { CartScreen } from '../screens/customer/CartScreen';
import { OrderHistoryScreen } from '../screens/customer/OrderHistoryScreen';
import { ProfileScreen } from '../screens/customer/ProfileScreen';
import { AddressScreen } from '../screens/customer/AddressScreen';
import { StoreDetailScreen } from '../screens/customer/StoreDetailScreen';
import { ProductSearchScreen } from '../screens/customer/ProductSearchScreen';
import { CheckoutScreen } from '../screens/customer/CheckoutScreen';
import { OrderTrackingScreen } from '../screens/customer/OrderTrackingScreen';

const Tabs = createBottomTabNavigator<CustomerTabsParamList>();
const Drawer = createDrawerNavigator<CustomerDrawerParamList>();
const Stack = createNativeStackNavigator<CustomerStackParamList>();

const tabIcon =
  (name: string) =>
  ({ color, size }: { color: string; size: number }) =>
    <Icon name={name} color={color} size={size} />;

const CustomerBottomTabs: React.FC = () => {
  const { t } = useTranslation();
  const cartCount = useCartStore(s => s.items.reduce((a, i) => a + i.quantity, 0));

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Home', tabBarIcon: tabIcon('home') }}
      />
      <Tabs.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: t('customer.yourCart'),
          tabBarIcon: tabIcon('cart'),
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
        }}
      />
      <Tabs.Screen
        name="Orders"
        component={OrderHistoryScreen}
        options={{ title: t('customer.orderHistory'), tabBarIcon: tabIcon('receipt') }}
      />
      <Tabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: t('customer.profile'), tabBarIcon: tabIcon('account') }}
      />
    </Tabs.Navigator>
  );
};

const CustomerDrawer: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerActiveTintColor: colors.primary,
        drawerLabelStyle: { fontWeight: '600' },
      }}>
      <Drawer.Screen
        name="Shop"
        component={CustomerBottomTabs}
        options={{
          title: 'Shop',
          drawerIcon: tabIcon('storefront'),
        }}
      />
      <Drawer.Screen
        name="Addresses"
        component={AddressScreen}
        options={{
          title: t('customer.myAddresses'),
          drawerIcon: tabIcon('map-marker'),
        }}
      />
    </Drawer.Navigator>
  );
};

export const CustomerNavigator: React.FC = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      animation: 'slide_from_right',
    }}>
    <Stack.Screen name="CustomerHome" component={CustomerDrawer} />
    <Stack.Screen name="StoreDetail" component={StoreDetailScreen} />
    <Stack.Screen name="ProductSearch" component={ProductSearchScreen} />
    <Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
    <Stack.Screen name="Address" component={AddressScreen} />
  </Stack.Navigator>
);
