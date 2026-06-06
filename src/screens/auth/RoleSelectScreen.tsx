/**
 * Role selection — three cards (Customer / Owner / Agent). Selecting one moves
 * to profile setup.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { AuthStackParamList } from '../../navigation/types';
import { UserRole } from '../../types';
import { colors } from '../../constants/colors';
import { Card } from '../../components/ui/Card';

type Props = NativeStackScreenProps<AuthStackParamList, 'RoleSelect'>;

interface RoleOption {
  role: UserRole;
  icon: string;
  titleKey: string;
  descKey: string;
  color: string;
}

const OPTIONS: RoleOption[] = [
  {
    role: 'customer',
    icon: 'cart',
    titleKey: 'auth.roleCustomer',
    descKey: 'auth.roleCustomerDesc',
    color: colors.primary,
  },
  {
    role: 'owner',
    icon: 'storefront',
    titleKey: 'auth.roleOwner',
    descKey: 'auth.roleOwnerDesc',
    color: colors.accent,
  },
  {
    role: 'agent',
    icon: 'bike-fast',
    titleKey: 'auth.roleAgent',
    descKey: 'auth.roleAgentDesc',
    color: colors.info,
  },
];

export const RoleSelectScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{t('auth.selectRole')}</Text>

        {OPTIONS.map(opt => (
          <Card
            key={opt.role}
            onPress={() => navigation.navigate('ProfileSetup', { role: opt.role })}
            style={styles.card}>
            <View style={styles.cardRow}>
              <View style={[styles.iconWrap, { backgroundColor: `${opt.color}22` }]}>
                <Icon name={opt.icon} size={32} color={opt.color} />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{t(opt.titleKey)}</Text>
                <Text style={styles.cardDesc}>{t(opt.descKey)}</Text>
              </View>
              <Icon name="chevron-right" size={24} color={colors.textMuted} />
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, gap: 16 },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  card: {},
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  cardDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
});
