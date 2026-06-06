/**
 * Navigation param lists. Centralised so screens and navigators share one
 * source of truth without circular imports.
 */
import { NavigatorScreenParams } from '@react-navigation/native';
import { UserRole } from '../types';

export type AuthStackParamList = {
  Splash: undefined;
  PhoneLogin: undefined;
  OTPVerify: { phone: string };
  RoleSelect: undefined;
  ProfileSetup: { role: UserRole };
};

export type CustomerTabsParamList = {
  Home: undefined;
  Cart: undefined;
  Orders: undefined;
  Profile: undefined;
};

export type CustomerDrawerParamList = {
  Shop: NavigatorScreenParams<CustomerTabsParamList> | undefined;
  Addresses: { selectMode?: boolean } | undefined;
};

export type CustomerStackParamList = {
  CustomerHome: NavigatorScreenParams<CustomerDrawerParamList> | undefined;
  StoreDetail: { storeId: string };
  ProductSearch: { storeId?: string } | undefined;
  Checkout: undefined;
  OrderTracking: { orderId: string };
  Address: { selectMode?: boolean } | undefined;
};

export type OwnerTabsParamList = {
  Dashboard: undefined;
  OrderManagement: undefined;
  Inventory: undefined;
  SlotSettings: undefined;
  OwnerEarnings: undefined;
};

export type OwnerStackParamList = {
  OwnerHome: NavigatorScreenParams<OwnerTabsParamList> | undefined;
  AddProduct: { productId?: string } | undefined;
};

export type AgentTabsParamList = {
  AgentHome: undefined;
  AgentEarnings: undefined;
};

export type AgentStackParamList = {
  AgentHomeTabs: NavigatorScreenParams<AgentTabsParamList> | undefined;
  ActiveDelivery: { orderId: string };
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  Customer: NavigatorScreenParams<CustomerStackParamList> | undefined;
  Owner: NavigatorScreenParams<OwnerStackParamList> | undefined;
  Agent: NavigatorScreenParams<AgentStackParamList> | undefined;
};
