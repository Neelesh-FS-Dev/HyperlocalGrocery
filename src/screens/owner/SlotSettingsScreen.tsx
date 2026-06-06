/**
 * Slot settings — toggle each delivery slot on/off and set its max orders, then
 * apply to today, tomorrow or both.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Switch } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { SLOT_DEFINITIONS } from '../../constants/slots';
import { SlotName } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { todayKey, tomorrowKey } from '../../utils/dateHelpers';
import { useAuthStore } from '../../store/authStore';
import { applySlotSettings, getSlotsForDate } from '../../services/storeService';

type SlotConfig = Record<SlotName, { isEnabled: boolean; maxOrders: string }>;

const defaultConfig = (): SlotConfig =>
  SLOT_DEFINITIONS.reduce((acc, def) => {
    acc[def.slot] = {
      isEnabled: true,
      maxOrders: String(def.defaultMaxOrders),
    };
    return acc;
  }, {} as SlotConfig);

export const SlotSettingsScreen: React.FC = () => {
  const { t } = useTranslation();
  const storeId = useAuthStore(s => s.storeId);
  const [config, setConfig] = useState<SlotConfig>(defaultConfig());
  const [saving, setSaving] = useState(false);

  // Prefill from today's stored slots if present.
  useEffect(() => {
    if (!storeId) return;
    getSlotsForDate(storeId, todayKey()).then(slots => {
      if (!slots.length) return;
      setConfig(prev => {
        const next = { ...prev };
        for (const s of slots) {
          next[s.slot] = {
            isEnabled: s.isEnabled !== false,
            maxOrders: String(s.maxOrders),
          };
        }
        return next;
      });
    });
  }, [storeId]);

  const apply = async (dates: string[]) => {
    if (!storeId) return;
    setSaving(true);
    try {
      const payload = SLOT_DEFINITIONS.reduce((acc, def) => {
        acc[def.slot] = {
          maxOrders: Math.max(0, Number(config[def.slot].maxOrders) || 0),
          isEnabled: config[def.slot].isEnabled,
        };
        return acc;
      }, {} as Record<SlotName, { maxOrders: number; isEnabled: boolean }>);

      await Promise.all(dates.map(d => applySlotSettings(storeId, d, payload)));
      Toast.show({ type: 'success', text1: t('toast.slotUpdated') });
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('owner.slotSettings')}</Text>
      <ScrollView contentContainerStyle={styles.scroll}>
        {SLOT_DEFINITIONS.map(def => {
          const c = config[def.slot];
          return (
            <Card key={def.slot} style={styles.slotCard}>
              <View style={styles.slotHead}>
                <View style={styles.slotTitleRow}>
                  <Icon
                    name={
                      def.slot === 'morning'
                        ? 'weather-sunset-up'
                        : def.slot === 'afternoon'
                        ? 'weather-sunny'
                        : 'weather-night'
                    }
                    size={22}
                    color={colors.primary}
                  />
                  <View>
                    <Text style={styles.slotLabel}>{def.label}</Text>
                    <Text style={styles.slotTime}>{def.displayTime}</Text>
                  </View>
                </View>
                <Switch
                  value={c.isEnabled}
                  onValueChange={v =>
                    setConfig(prev => ({
                      ...prev,
                      [def.slot]: { ...prev[def.slot], isEnabled: v },
                    }))
                  }
                  color={colors.primary}
                />
              </View>
              {c.isEnabled && (
                <View style={styles.maxRow}>
                  <Text style={styles.maxLabel}>{t('owner.maxOrders')}</Text>
                  <View style={styles.maxInput}>
                    <Input
                      value={c.maxOrders}
                      onChangeText={v =>
                        setConfig(prev => ({
                          ...prev,
                          [def.slot]: {
                            ...prev[def.slot],
                            maxOrders: v.replace(/[^\d]/g, '').slice(0, 4),
                          },
                        }))
                      }
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
              )}
            </Card>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <Button
            label={t('owner.applyToday')}
            variant="outline"
            fullWidth={false}
            style={styles.footerBtn}
            loading={saving}
            onPress={() => apply([todayKey()])}
          />
          <Button
            label={t('owner.applyTomorrow')}
            variant="outline"
            fullWidth={false}
            style={styles.footerBtn}
            loading={saving}
            onPress={() => apply([tomorrowKey()])}
          />
        </View>
        <Button
          label={t('owner.applyAll')}
          loading={saving}
          onPress={() => apply([todayKey(), tomorrowKey()])}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  scroll: { padding: 12, gap: 12 },
  slotCard: { gap: 8 },
  slotHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slotTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  slotLabel: { fontSize: 16, fontWeight: '800', color: colors.text },
  slotTime: { fontSize: 12, color: colors.textSecondary },
  maxRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  maxLabel: { fontSize: 14, color: colors.textSecondary, flex: 1 },
  maxInput: { width: 100 },
  footer: {
    padding: 16,
    gap: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  footerBtn: { flex: 1 },
});
