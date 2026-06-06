/**
 * Delivery slot picker — date tabs (today/tomorrow) + slot cards. Reads live
 * slot capacity for the store/date and disables full or disabled slots.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { SLOT_DEFINITIONS, buildSlotId } from '../../constants/slots';
import { Slot, SlotName, DeliverySlotSelection } from '../../types';
import { todayKey, tomorrowKey, labelForDateKey } from '../../utils/dateHelpers';
import { subscribeSlotsForDate } from '../../services/storeService';
import { colors } from '../../constants/colors';

interface DeliverySlotPickerProps {
  storeId: string;
  value: DeliverySlotSelection | null;
  onChange: (selection: DeliverySlotSelection) => void;
}

export const DeliverySlotPicker: React.FC<DeliverySlotPickerProps> = ({
  storeId,
  value,
  onChange,
}) => {
  const { t } = useTranslation();
  const dates = useMemo(() => [todayKey(), tomorrowKey()], []);
  const [activeDate, setActiveDate] = useState<string>(value?.date ?? dates[0]);
  const [slots, setSlots] = useState<Record<string, Slot>>({});

  useEffect(() => {
    const unsubscribe = subscribeSlotsForDate(storeId, activeDate, list => {
      const map: Record<string, Slot> = {};
      for (const s of list) map[buildSlotId(s.date, s.slot)] = s;
      setSlots(map);
    });
    return unsubscribe;
  }, [storeId, activeDate]);

  const isFull = (slot: SlotName): boolean => {
    const doc = slots[buildSlotId(activeDate, slot)];
    if (!doc) return false; // not configured -> treated as open with default cap
    if (doc.isEnabled === false) return true;
    return doc.currentOrders >= doc.maxOrders;
  };

  return (
    <View>
      <View style={styles.dateRow}>
        {dates.map(d => {
          const active = activeDate === d;
          return (
            <Pressable
              key={d}
              onPress={() => setActiveDate(d)}
              style={[styles.dateTab, active && styles.dateTabActive]}>
              <Text style={[styles.dateText, active && styles.dateTextActive]}>
                {labelForDateKey(d)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.slots}>
        {SLOT_DEFINITIONS.map(def => {
          const full = isFull(def.slot);
          const selected =
            value?.date === activeDate && value?.slot === def.slot;
          return (
            <Pressable
              key={def.slot}
              disabled={full}
              onPress={() => onChange({ date: activeDate, slot: def.slot })}
              style={[
                styles.slotCard,
                selected && styles.slotSelected,
                full && styles.slotFull,
              ]}>
              <Icon
                name={
                  def.slot === 'morning'
                    ? 'weather-sunset-up'
                    : def.slot === 'afternoon'
                    ? 'weather-sunny'
                    : 'weather-night'
                }
                size={22}
                color={
                  full
                    ? colors.textMuted
                    : selected
                    ? colors.white
                    : colors.primary
                }
              />
              <Text
                style={[
                  styles.slotLabel,
                  selected && styles.slotLabelSelected,
                  full && styles.slotLabelFull,
                ]}>
                {def.label}
              </Text>
              <Text
                style={[
                  styles.slotTime,
                  selected && styles.slotLabelSelected,
                  full && styles.slotLabelFull,
                ]}>
                {def.displayTime}
              </Text>
              {full && <Text style={styles.fullTag}>{t('customer.slotFull')}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  dateTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  dateTabActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  dateText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  dateTextActive: { color: colors.primaryDark },
  slots: { flexDirection: 'row', gap: 10 },
  slotCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotFull: { backgroundColor: colors.background, borderColor: colors.border },
  slotLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  slotLabelSelected: { color: colors.white },
  slotLabelFull: { color: colors.textMuted },
  slotTime: { fontSize: 10, color: colors.textSecondary, textAlign: 'center' },
  fullTag: { fontSize: 10, color: colors.error, fontWeight: '700' },
});
