/**
 * Store-owner navigation: a Stack wrapping bottom Tabs, plus a pushed
 * AddProduct screen.
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { OwnerStackParamList, OwnerTabsParamList } from './types';
import { colors } from '../constants/colors';

import { OwnerDashboardScreen } from '../screens/owner/OwnerDashboardScreen';
import { OrderManagementScreen } from '../screens/owner/OrderManagementScreen';
import { InventoryScreen } from '../screens/owner/InventoryScreen';
import { SlotSettingsScreen } from '../screens/owner/SlotSettingsScreen';
import { OwnerEarningsScreen } from '../screens/owner/OwnerEarningsScreen';
import { AddProductScreen } from '../screens/owner/AddProductScreen';

const Tabs = createBottomTabNavigator<OwnerTabsParamList>();
const Stack = createNativeStackNavigator<OwnerStackParamList>();

const tabIcon =
  (name: string) =>
  ({ color, size }: { color: string; size: number }) =>
    <Icon name={name} color={color} size={size} />;

const OwnerBottomTabs: React.FC = () => {
  const { t } = useTranslation();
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
        name="Dashboard"
        component={OwnerDashboardScreen}
        options={{ title: t('owner.dashboard'), tabBarIcon: tabIcon('view-dashboard') }}
      />
      <Tabs.Screen
        name="OrderManagement"
        component={OrderManagementScreen}
        options={{ title: t('owner.orders'), tabBarIcon: tabIcon('clipboard-list') }}
      />
      <Tabs.Screen
        name="Inventory"
        component={InventoryScreen}
        options={{ title: t('owner.inventory'), tabBarIcon: tabIcon('package-variant') }}
      />
      <Tabs.Screen
        name="SlotSettings"
        component={SlotSettingsScreen}
        options={{ title: t('owner.slotSettings'), tabBarIcon: tabIcon('clock-outline') }}
      />
      <Tabs.Screen
        name="OwnerEarnings"
        component={OwnerEarningsScreen}
        options={{ title: t('owner.earnings'), tabBarIcon: tabIcon('cash-multiple') }}
      />
    </Tabs.Navigator>
  );
};

export const OwnerNavigator: React.FC = () => (
  <Stack.Navigator
    screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="OwnerHome" component={OwnerBottomTabs} />
    <Stack.Screen name="AddProduct" component={AddProductScreen} />
  </Stack.Navigator>
);
