/**
 * Add product — image picker (uploaded to Firebase Storage), category selector
 * and product fields, saved to the store's products subcollection.
 */
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { CATEGORIES } from '../../constants/categories';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { addProduct } from '../../services/productService';
import { uploadProductImage } from '../../services/storageService';

export const AddProductScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const storeId = useAuthStore(s => s.storeId);

  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].name);
  const [price, setPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [localImage, setLocalImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.7,
      selectionLimit: 1,
    });
    const uri = result.assets?.[0]?.uri;
    if (uri) setLocalImage(uri);
  };

  const canSubmit =
    name.trim().length >= 2 &&
    Number(price) > 0 &&
    Number(mrp) > 0 &&
    unit.trim().length > 0 &&
    Number(stock) >= 0;

  const handleSave = async () => {
    if (!storeId || !canSubmit) return;
    setSaving(true);
    try {
      let imageUrl = '';
      if (localImage) {
        imageUrl = await uploadProductImage(storeId, localImage);
      }
      await addProduct(storeId, {
        name,
        category,
        price: Number(price),
        mrp: Number(mrp),
        unit: unit.trim(),
        stock: Number(stock),
        imageUrl,
      });
      Toast.show({ type: 'success', text1: t('toast.productAdded') });
      navigation.goBack();
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: t('toast.somethingWrong'),
        text2: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('owner.addProduct')}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled">
        {/* Image */}
        <Pressable style={styles.imagePicker} onPress={pickImage}>
          {localImage ? (
            <Image source={{ uri: localImage }} style={styles.image} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Icon name="camera-plus" size={36} color={colors.primary} />
              <Text style={styles.uploadText}>{t('owner.uploadImage')}</Text>
            </View>
          )}
        </Pressable>

        <Input label={t('owner.productName')} value={name} onChangeText={setName} />

        <Text style={styles.label}>{t('owner.category')}</Text>
        <View style={styles.categoryWrap}>
          {CATEGORIES.map(c => {
            const active = category === c.name;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.name)}
                style={[styles.catChip, active && styles.catChipActive]}>
                <Text style={[styles.catText, active && styles.catTextActive]}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.row}>
          <View style={styles.flex}>
            <Input
              label={t('owner.price')}
              value={price}
              onChangeText={v => setPrice(v.replace(/[^\d.]/g, ''))}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.flex}>
            <Input
              label={t('owner.mrp')}
              value={mrp}
              onChangeText={v => setMrp(v.replace(/[^\d.]/g, ''))}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.flex}>
            <Input label={t('owner.unit')} value={unit} onChangeText={setUnit} />
          </View>
          <View style={styles.flex}>
            <Input
              label={t('owner.stock')}
              value={stock}
              onChangeText={v => setStock(v.replace(/[^\d]/g, ''))}
              keyboardType="number-pad"
            />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={t('common.save')}
          onPress={handleSave}
          loading={saving}
          disabled={!canSubmit}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  scroll: { padding: 16, gap: 8, paddingBottom: 24 },
  imagePicker: {
    height: 160,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
    marginBottom: 8,
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.background,
  },
  uploadText: { color: colors.primary, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 4 },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  catTextActive: { color: colors.white },
  row: { flexDirection: 'row', gap: 12 },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
