import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFonts } from '@/constants/brand';
import {
  photoSource,
  updateProduct,
  useProduct,
  type ProductAvailability,
  type ProductImageInput,
} from '@/data/demo-products';

function editPhotoUri(photo: ProductImageInput) {
  if (typeof photo === 'number') return String(photo);
  if (typeof photo === 'string') return photo;
  return photo.uri;
}

const AVAILABILITY = ['In stock', 'Low stock', 'Made to order'] as const satisfies readonly ProductAvailability[];

// ponytail: expo-image-picker on web dispatches an untrusted click, so the file dialog never opens
function pickWebImages(options: {
  multiple: boolean;
  limit: number;
  capture?: boolean;
}): Promise<string[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = options.multiple;
    if (options.capture) input.setAttribute('capture', 'environment');
    input.style.display = 'none';

    let settled = false;
    const finish = (uris: string[]) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(uris);
    };

    input.addEventListener('change', () => {
      const files = Array.from(input.files ?? []).slice(0, options.limit);
      finish(files.map((file) => URL.createObjectURL(file)));
    });
    input.addEventListener('cancel', () => finish([]));
    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Stitch: Edit Product — Rahul Textile (full page, not modal).
 */
export default function EditProductScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = useProduct(String(id ?? '1'));

  const [name, setName] = useState(product?.name ?? '');
  const [availability, setAvailability] = useState<ProductAvailability>(
    product?.availability ?? 'In stock',
  );
  const [photos, setPhotos] = useState<ProductImageInput[]>(
    [...(product?.images ?? [])].slice(0, 4),
  );
  const [showAvailability, setShowAvailability] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (!product) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.missing}>Product not found</Text>
        <Pressable style={styles.iconBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={20} color={Brand.onSurface} />
        </Pressable>
      </View>
    );
  }

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const remainingSlots = () => 4 - photos.length;

  const setCover = (index: number) => {
    if (index <= 0) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return next;
    });
    showToast('Cover photo updated');
  };

  const removePhoto = (index: number) => {
    if (photos.length <= 1) {
      showToast('Keep at least 1 photo');
      return;
    }
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const appendPhotos = (items: Array<{ uri: string; mimeType?: string | null }>) => {
    if (!items.length) return;
    setPhotos((prev) => {
      const room = 4 - prev.length;
      if (room <= 0) return prev;
      return [
        ...prev,
        ...items.slice(0, room).map((item) => ({
          uri: item.uri,
          mimeType: item.mimeType ?? undefined,
        })),
      ];
    });
  };

  const pickFromGallery = () => {
    const room = remainingSlots();
    if (room <= 0) {
      showToast('Maximum 4 photos per product');
      return;
    }

    if (Platform.OS === 'web') {
      void pickWebImages({ multiple: room > 1, limit: room }).then((uris) =>
        appendPhotos(uris.map((uri) => ({ uri }))),
      );
      return;
    }

    void (async () => {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast('Photo library permission needed');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: room > 1,
        selectionLimit: room,
        quality: 0.85,
      });

      if (result.canceled) return;
      appendPhotos(
        result.assets.map((asset) => ({
          uri: asset.uri,
          mimeType: asset.mimeType,
        })),
      );
    })();
  };

  const takePhoto = () => {
    const room = remainingSlots();
    if (room <= 0) {
      showToast('Maximum 4 photos per product');
      return;
    }

    if (Platform.OS === 'web') {
      void pickWebImages({ multiple: false, limit: 1, capture: true }).then((uris) =>
        appendPhotos(uris.map((uri) => ({ uri }))),
      );
      return;
    }

    void (async () => {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        showToast('Camera permission needed');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });

      if (result.canceled || !result.assets[0]?.uri) return;
      appendPhotos([
        { uri: result.assets[0].uri, mimeType: result.assets[0].mimeType },
      ]);
    })();
  };

  const openPhotoSource = () => {
    if (remainingSlots() <= 0) {
      showToast('Maximum 4 photos per product');
      return;
    }

    Alert.alert('Add photo', 'Choose Camera or Gallery', [
      { text: 'Camera', onPress: takePhoto },
      { text: 'Gallery', onPress: pickFromGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const onSave = async () => {
    if (saving) return;
    if (!name.trim()) {
      showToast('Enter a product name');
      return;
    }
    if (photos.length < 1) {
      showToast('Keep at least 1 photo');
      return;
    }

    setSaving(true);
    try {
      await updateProduct(product.id, {
        name: name.trim(),
        availability,
        images: photos,
      });
      showToast('Changes saved');
      setTimeout(() => router.back(), 650);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.back()}
            accessibilityLabel="Go back to product details">
            <MaterialIcons name="arrow-back" size={20} color={Brand.onSurface} />
          </Pressable>
          <View>
            <Text style={styles.title}>Edit product</Text>
            <Text style={styles.subtitle}>Rahul Textile</Text>
          </View>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Editing</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Photos</Text>
            <Text style={styles.mono}>{photos.length}/4 photos</Text>
          </View>

          <View style={styles.photoGrid}>
            {photos.map((src, index) => (
              <Pressable
                key={`${index}-${editPhotoUri(src)}`}
                style={[styles.photoCell, index === 0 && styles.photoCover]}
                onPress={() => setCover(index)}>
                <Image
                  source={photoSource(
                    typeof src === 'number' || typeof src === 'string' ? src : src.uri,
                  )}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                {index === 0 ? (
                  <View style={styles.coverTag}>
                    <Text style={styles.coverTagText}>Cover</Text>
                  </View>
                ) : null}
                <Pressable
                  style={styles.removePhoto}
                  onPress={() => removePhoto(index)}
                  hitSlop={6}
                  accessibilityLabel={`Remove photo ${index + 1}`}>
                  <MaterialIcons name="close" size={12} color={Brand.inverseOnSurface} />
                </Pressable>
              </Pressable>
            ))}

            {photos.length < 4 ? (
              <Pressable
                style={styles.uploadCell}
                onPress={openPhotoSource}
                accessibilityLabel="Upload photo">
                <MaterialIcons name="add-a-photo" size={18} color={Brand.onSurfaceVariant} />
                <Text style={styles.uploadLabel}>Upload</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.hint}>Tap a photo to set it as cover.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.label}>Product name</Text>
              <Text style={styles.mono}>{name.length}/80</Text>
            </View>
            <TextInput
              value={name}
              onChangeText={(v) => setName(v.slice(0, 80))}
              maxLength={80}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Availability</Text>
            <Pressable
              style={styles.input}
              onPress={() => setShowAvailability((v) => !v)}>
              <View style={styles.selectRow}>
                <Text style={styles.inputText}>{availability}</Text>
                <MaterialIcons
                  name="keyboard-arrow-down"
                  size={22}
                  color={Brand.onSurfaceVariant}
                />
              </View>
            </Pressable>
            {showAvailability ? (
              <View style={styles.dropdown}>
                {AVAILABILITY.map((option) => (
                  <Pressable
                    key={option}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setAvailability(option);
                      setShowAvailability(false);
                    }}>
                    <Text
                      style={[
                        styles.inputText,
                        option === availability && styles.optionActive,
                      ]}>
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelLabel}>Cancel</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.saveBtn,
            (pressed || saving) && styles.savePressed,
          ]}
          disabled={saving}
          onPress={onSave}>
          <Text style={styles.saveLabel}>{saving ? 'Saving…' : 'Save changes'}</Text>
        </Pressable>
      </View>

      {toast ? (
        <View style={styles.toast}>
          <MaterialIcons name="check-circle" size={18} color={Brand.inverseOnSurface} />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Brand.surface },
  centered: { alignItems: 'center', justifyContent: 'center', gap: 16 },
  missing: {
    fontFamily: BrandFonts.body,
    fontSize: 14,
    color: Brand.onSurfaceVariant,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Brand.outlineVariant,
    backgroundColor: Brand.surface,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: BrandFonts.display,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  subtitle: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    color: Brand.onSurfaceVariant,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: Brand.surfaceContainer,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
  },
  badgeText: {
    fontFamily: BrandFonts.label,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.onSurfaceVariant,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  card: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: Brand.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  mono: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    color: Brand.onSurfaceVariant,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoCell: {
    width: '22.5%',
    aspectRatio: 1,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLow,
  },
  photoCover: {
    borderWidth: 2,
    borderColor: Brand.primary,
  },
  coverTag: {
    position: 'absolute',
    left: 2,
    bottom: 2,
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: Brand.primary,
  },
  coverTagText: {
    fontFamily: BrandFonts.label,
    fontSize: 11,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  removePhoto: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 999,
    backgroundColor: 'rgba(49, 48, 45, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadCell: {
    width: '22.5%',
    aspectRatio: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Brand.outline,
    backgroundColor: Brand.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  uploadLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 11,
    fontWeight: '700',
    color: Brand.onSurfaceVariant,
  },
  hint: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    color: Brand.onSurfaceVariant,
  },
  field: {
    gap: 4,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Brand.surface,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    fontFamily: BrandFonts.body,
    fontSize: 16,
    color: Brand.onSurface,
    justifyContent: 'center',
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputText: {
    fontFamily: BrandFonts.body,
    fontSize: 16,
    color: Brand.onSurface,
  },
  optionActive: {
    fontFamily: BrandFonts.label,
    fontWeight: '700',
    color: Brand.primary,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Brand.surfaceContainerLowest,
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Brand.outlineVariant,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Brand.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: Brand.surface,
  },
  cancelBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  saveBtn: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePressed: {
    backgroundColor: Brand.primaryContainer,
    transform: [{ scale: 0.99 }],
  },
  saveLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 96,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Brand.inverseSurface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastText: {
    flex: 1,
    fontFamily: BrandFonts.body,
    fontSize: 14,
    color: Brand.inverseOnSurface,
  },
});
