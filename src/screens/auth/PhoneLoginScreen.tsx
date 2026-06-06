/**
 * Phone-login screen — collects a 10-digit Indian number and starts Firebase
 * phone auth.
 */
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { TextInput as PaperTextInput } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { validatePhoneInput, normalizePhone } from '../../utils/validatePhone';
import { signInWithPhone } from '../../services/authService';

type Props = NativeStackScreenProps<AuthStackParamList, 'PhoneLogin'>;

export const PhoneLoginScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    const { valid } = validatePhoneInput(phone);
    if (!valid) {
      setError(t('auth.invalidPhone'));
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      await signInWithPhone(phone);
      navigation.navigate('OTPVerify', { phone: normalizePhone(phone) });
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: t('toast.somethingWrong'),
        text2: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Icon name="cellphone-message" size={48} color={colors.primary} />
          </View>
          <Text style={styles.title}>{t('auth.enterPhone')}</Text>
          <Text style={styles.subtitle}>{t('auth.phoneHint')}</Text>

          <Input
            value={phone}
            onChangeText={v => {
              setPhone(v.replace(/[^\d]/g, '').slice(0, 10));
              setError(undefined);
            }}
            keyboardType="phone-pad"
            placeholder={t('auth.phonePlaceholder')}
            maxLength={10}
            error={error}
            left={<TextInputAffix />}
            autoFocus
          />
        </View>

        <View style={styles.footer}>
          <Button
            label={t('auth.sendOtp')}
            onPress={handleSendOtp}
            loading={loading}
            disabled={phone.length !== 10}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// react-native-paper Affix for the +91 prefix.
const TextInputAffix = () => <PaperTextInput.Affix text="+91  " />;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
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
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 6, marginBottom: 28 },
  footer: { padding: 24 },
});
