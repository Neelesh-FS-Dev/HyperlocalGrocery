/**
 * Splash screen — shows the logo for ~2s while the auth state resolves, then
 * routes to PhoneLogin if no session exists. (When a session does exist,
 * RootNavigator swaps this whole stack out for the role navigator.)
 */
import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { useAuthStore } from '../../store/authStore';

type Props = NativeStackScreenProps<AuthStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const initialized = useAuthStore(s => s.initialized);
  const user = useAuthStore(s => s.user);

  useEffect(() => {
    const timer = setTimeout(() => {
      // Only fall through to login if auth has resolved and there's no user.
      if (initialized && !user) {
        navigation.replace('PhoneLogin');
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [initialized, user, navigation]);

  // If auth resolves after the timer (no user), move on immediately.
  useEffect(() => {
    if (initialized && !user) {
      const t2 = setTimeout(() => navigation.replace('PhoneLogin'), 300);
      return () => clearTimeout(t2);
    }
  }, [initialized, user, navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.logoCircle}>
        <Icon name="basket" size={64} color={colors.white} />
      </View>
      <Text style={styles.appName}>{config.APP_NAME}</Text>
      <Text style={styles.tagline}>{t('auth.tagline')}</Text>
      <ActivityIndicator
        color={colors.white}
        style={styles.loader}
        size="small"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  appName: { fontSize: 32, fontWeight: '800', color: colors.white },
  tagline: {
    fontSize: 14,
    color: colors.primaryLight,
    marginTop: 8,
    textAlign: 'center',
  },
  loader: { marginTop: 40 },
});
