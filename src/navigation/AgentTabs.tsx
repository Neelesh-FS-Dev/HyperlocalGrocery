/**
 * Delivery-agent navigation: a Stack wrapping bottom Tabs, plus a pushed
 * ActiveDelivery screen.
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { AgentStackParamList, AgentTabsParamList } from './types';
import { colors } from '../constants/colors';

import { AgentHomeScreen } from '../screens/agent/AgentHomeScreen';
import { AgentEarningsScreen } from '../screens/agent/AgentEarningsScreen';
import { ActiveDeliveryScreen } from '../screens/agent/ActiveDeliveryScreen';

const Tabs = createBottomTabNavigator<AgentTabsParamList>();
const Stack = createNativeStackNavigator<AgentStackParamList>();

const tabIcon =
  (name: string) =>
  ({ color, size }: { color: string; size: number }) =>
    <Icon name={name} color={color} size={size} />;

const AgentBottomTabs: React.FC = () => {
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
        name="AgentHome"
        component={AgentHomeScreen}
        options={{ title: t('agent.home'), tabBarIcon: tabIcon('bike-fast') }}
      />
      <Tabs.Screen
        name="AgentEarnings"
        component={AgentEarningsScreen}
        options={{ title: t('agent.earnings'), tabBarIcon: tabIcon('cash-multiple') }}
      />
    </Tabs.Navigator>
  );
};

export const AgentNavigator: React.FC = () => (
  <Stack.Navigator
    screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="AgentHomeTabs" component={AgentBottomTabs} />
    <Stack.Screen name="ActiveDelivery" component={ActiveDeliveryScreen} />
  </Stack.Navigator>
);
