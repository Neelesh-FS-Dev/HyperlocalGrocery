/**
 * Customer profile — user details, language toggle (English/Hindi), quick links
 * and logout.
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useNavigation,
  DrawerActions,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { Card } from '../../components/ui/Card';
import { useAuthStore } from '../../store/authStore';
import { signOut } from '../../services/authService';
import { setLanguage, AppLanguage } from '../../i18n';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

export const ProfileScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      // ignore
    } finally {
      await logout();
    }
  };

  const changeLanguage = async (lang: AppLanguage) => {
    await setLanguage(lang);
    Toast.show({ type: 'success', text1: t('toast.profileSaved') });
  };

  const Row = ({
    icon,
    label,
    onPress,
    danger,
  }: {
    icon: string;
    label: string;
    onPress: () => void;
    danger?: boolean;
  }) => (
    <Pressable style={styles.row} onPress={onPress}>
      <Icon
        name={icon}
        size={22}
        color={danger ? colors.error : colors.primary}
      />
      <Text style={[styles.rowLabel, danger && { color: colors.error }]}>
        {label}
      </Text>
      <Icon name="chevron-right" size={22} color={colors.textMuted} />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('customer.profile')}</Text>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* User header */}
        <Card style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() ?? 'U'}
            </Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userPhone}>{user?.phone}</Text>
          </View>
        </Card>

        {/* Language toggle */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{t('customer.language')}</Text>
          <View style={styles.langRow}>
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'hi', label: 'हिन्दी' },
              ] as { code: AppLanguage; label: string }[]
            ).map(l => {
              const active = i18n.language === l.code;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => changeLanguage(l.code)}
                  style={[styles.langBtn, active && styles.langBtnActive]}>
                  <Text style={[styles.langText, active && styles.langTextActive]}>
                    {l.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Links */}
        <Card style={styles.section} padded={false}>
          <Row
            icon="map-marker"
            label={t('customer.myAddresses')}
            onPress={() => navigation.navigate('Address', {})}
          />
          <View style={styles.divider} />
          <Row
            icon="cog-outline"
            label="Manage account"
            onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          />
        </Card>

        <Card style={styles.section} padded={false}>
          <Row
            icon="logout"
            label={t('customer.logout')}
            onPress={handleLogout}
            danger
          />
        </Card>

        <Text style={styles.version}>{config.APP_NAME} v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  scroll: { padding: 12, gap: 12, paddingBottom: 24 },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 24, fontWeight: '800' },
  userName: { fontSize: 18, fontWeight: '800', color: colors.text },
  userPhone: { fontSize: 14, color: colors.textSecondary },
  section: {},
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 12 },
  langRow: { flexDirection: 'row', gap: 12 },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  langBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  langText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  langTextActive: { color: colors.primaryDark },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  divider: { height: 1, backgroundColor: colors.divider, marginLeft: 52 },
  version: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginTop: 8 },
});
