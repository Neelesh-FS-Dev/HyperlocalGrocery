/**
 * OTP verification — 6-digit input, auto-submit, resend with countdown. On
 * success routes by role (handled by RootNavigator) or to RoleSelect for new
 * users.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { OTPInput } from '../../components/ui/OTPInput';
import { Button } from '../../components/ui/Button';
import {
  confirmOtp,
  getPendingConfirmation,
  signInWithPhone,
  getUserProfile,
} from '../../services/authService';
import { getStoreByOwner } from '../../services/storeService';
import { useAuthStore } from '../../store/authStore';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTPVerify'>;

export const OTPVerifyScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { phone } = route.params;
  const setUser = useAuthStore(s => s.setUser);
  const setStoreId = useAuthStore(s => s.setStoreId);

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState<number>(config.OTP_RESEND_SECONDS);
  const submittingRef = useRef(false);

  // Resend countdown
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const handleVerify = async (value: string) => {
    if (submittingRef.current) return;
    if (value.length !== 6) {
      Toast.show({ type: 'error', text1: t('auth.invalidOtp') });
      return;
    }
    const confirmation = getPendingConfirmation();
    if (!confirmation) {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
      navigation.goBack();
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const firebaseUser = await confirmOtp(confirmation, value);
      const profile = await getUserProfile(firebaseUser.uid);
      if (profile) {
        if (profile.role === 'owner') {
          const store = await getStoreByOwner(firebaseUser.uid);
          setStoreId(store?.id ?? null);
        }
        setUser(profile); // RootNavigator swaps to the role navigator
      } else {
        navigation.replace('RoleSelect');
      }
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: t('auth.invalidOtp'),
        text2: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleResend = async () => {
    try {
      await signInWithPhone(phone);
      setSeconds(config.OTP_RESEND_SECONDS);
      Toast.show({ type: 'success', text1: t('auth.resendOtp') });
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Icon name="shield-check" size={48} color={colors.primary} />
        </View>
        <Text style={styles.title}>{t('auth.verifyOtp')}</Text>
        <Text style={styles.subtitle}>
          {t('auth.otpSentTo', { phone: `+91 ${phone}` })}
        </Text>

        <View style={styles.otp}>
          <OTPInput length={6} onChange={setCode} onComplete={handleVerify} />
        </View>

        <View style={styles.resendRow}>
          {seconds > 0 ? (
            <Text style={styles.resendMuted}>
              {t('auth.resendIn', { seconds })}
            </Text>
          ) : (
            <Pressable onPress={handleResend}>
              <Text style={styles.resendLink}>{t('auth.resendOtp')}</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label={t('auth.verifyOtp')}
          onPress={() => handleVerify(code)}
          loading={loading}
          disabled={code.length !== 6}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { flex: 1, padding: 24, paddingTop: 48 },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 32,
  },
  otp: { marginBottom: 24 },
  resendRow: { alignItems: 'center' },
  resendMuted: { color: colors.textMuted, fontSize: 14 },
  resendLink: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  footer: { padding: 24 },
});
