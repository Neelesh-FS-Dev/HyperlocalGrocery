/**
 * Horizontally-scrolling category chips. Tapping a chip toggles the active
 * selection.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { CATEGORIES } from '../../constants/categories';
import { Category } from '../../types';
import { colors } from '../../constants/colors';

interface CategoryChipsProps {
  selected?: string | null;
  onSelect: (category: Category | null) => void;
  categories?: Category[];
}

export const CategoryChips: React.FC<CategoryChipsProps> = ({
  selected,
  onSelect,
  categories = CATEGORIES,
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.container}>
    {categories.map(cat => {
      const active = selected === cat.id;
      return (
        <Pressable
          key={cat.id}
          onPress={() => onSelect(active ? null : cat)}
          style={[styles.chip, active && styles.chipActive]}>
          <View style={[styles.iconCircle, active && styles.iconCircleActive]}>
            <Icon
              name={cat.icon}
              size={22}
              color={active ? colors.white : colors.primary}
            />
          </View>
          <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
            {cat.name}
          </Text>
        </Pressable>
      );
    })}
  </ScrollView>
);

const styles = StyleSheet.create({
  container: { paddingHorizontal: 12, gap: 14, paddingVertical: 4 },
  chip: { alignItems: 'center', width: 72 },
  chipActive: {},
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconCircleActive: { backgroundColor: colors.primary },
  label: { fontSize: 11, color: colors.textSecondary, textAlign: 'center' },
  labelActive: { color: colors.primary, fontWeight: '700' },
});
