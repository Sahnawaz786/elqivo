import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ColorSwatch } from '@/components/ColorSwatch';
import { Brand, BrandFonts } from '@/constants/brand';
import {
  TEXTILE_COLORS,
  TEXTILE_COLOR_QUICK_PICKS,
  type TextileColor,
} from '@/constants/textile-colors';
import { addProduct, photoSource, type PhotoSource } from '@/data/demo-products';

type LocalPhoto = {
  id: string;
  source: PhotoSource;
  mimeType?: string;
  isCover?: boolean;
};

const BRAND_NAME = 'SILK MARK INDIA';
const NAME_MAX = 80;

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
 * Stitch: Add Product — Rahul Textile
 * Photos, locked brand, product name, color quick-picks + All colors sheet.
 */
export default function AddProductScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [selectedColor, setSelectedColor] = useState<TextileColor>(TEXTILE_COLORS[0]);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const [colorQuery, setColorQuery] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const filteredColors = useMemo(() => {
    const q = colorQuery.trim().toLowerCase();
    if (!q) return TEXTILE_COLORS;
    return TEXTILE_COLORS.filter((c) => c.name.toLowerCase().includes(q));
  }, [colorQuery]);

  const remainingSlots = () => 4 - photos.length;

  const appendPhotos = (
    items: Array<{ uri: string; mimeType?: string | null }>,
  ) => {
    if (!items.length) return;
    setPhotos((prev) => {
      const room = 4 - prev.length;
      if (room <= 0) return prev;
      const added = items.slice(0, room).map((item, i) => ({
        id: `${Date.now()}-${i}`,
        source: item.uri,
        mimeType: item.mimeType ?? undefined,
        isCover: prev.length === 0 && i === 0,
      }));
      const next = [...prev, ...added];
      return next.map((p, i) => ({ ...p, isCover: i === 0 }));
    });
  };

  const pickFromGallery = () => {
    const room = remainingSlots();
    if (room <= 0) {
      showToast('Maximum 4 photos');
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
      showToast('Maximum 4 photos');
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
      showToast('Maximum 4 photos');
      return;
    }

    Alert.alert('Add photo', 'Choose Camera or Gallery', [
      { text: 'Camera', onPress: takePhoto },
      { text: 'Gallery', onPress: pickFromGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== id);
      return next.map((p, i) => ({ ...p, isCover: i === 0 }));
    });
  };

  const selectColor = (color: TextileColor) => {
    setSelectedColor(color);
  };

  const openColorSheet = () => {
    setColorQuery('');
    setColorSheetOpen(true);
  };

  const onPublish = async () => {
    if (publishing) return;
    if (!name.trim()) {
      showToast('Enter a product name');
      return;
    }
    if (photos.length < 1) {
      showToast('Add at least 1 photo');
      return;
    }

    setPublishing(true);
    try {
      const created = await addProduct({
        name: name.trim(),
        categoryLabel: selectedColor.name,
        images: photos.map((p) =>
          typeof p.source === 'string'
            ? { uri: p.source, mimeType: p.mimeType }
            : p.source,
        ),
      });
      showToast('Published to Rahul Textile');
      setTimeout(() => router.replace(`/product/${created.id}`), 700);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Publish failed');
      setPublishing(false);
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
            accessibilityLabel="Go back">
            <MaterialIcons name="arrow-back" size={20} color={Brand.onSurface} />
          </Pressable>
          <View>
            <Text style={styles.title}>Add product</Text>
            <Text style={styles.subtitle}>Rahul Textile</Text>
          </View>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>New item</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Product photos</Text>
            <Text style={styles.mono}>{photos.length}/4 photos</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoStrip}>
            {photos.map((photo) => (
              <View
                key={photo.id}
                style={[styles.photoItem, photo.isCover && styles.photoCover]}>
                <Image
                  source={photoSource(photo.source)}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                {photo.isCover ? (
                  <View style={styles.coverTag}>
                    <Text style={styles.coverTagText}>Cover</Text>
                  </View>
                ) : null}
                <Pressable style={styles.removePhoto} onPress={() => removePhoto(photo.id)}>
                  <MaterialIcons name="close" size={14} color={Brand.inverseOnSurface} />
                </Pressable>
              </View>
            ))}
            {photos.length < 4 ? (
              <Pressable style={styles.addPhoto} onPress={openPhotoSource}>
                <MaterialIcons name="add-a-photo" size={18} color={Brand.onSurfaceVariant} />
                <Text style={styles.addPhotoLabel}>Add photo</Text>
              </Pressable>
            ) : null}
          </ScrollView>
          <Text style={styles.hint}>
            First photo is shown as the catalog cover. Tap to reorder or add up to 4.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.label}>Brand name</Text>
              <View style={styles.lockedRow}>
                <MaterialIcons name="lock" size={14} color={Brand.onSurfaceVariant} />
                <Text style={styles.lockedText}>Locked</Text>
              </View>
            </View>
            <View style={styles.lockedInput}>
              <Text style={styles.lockedInputText}>{BRAND_NAME}</Text>
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.label}>Product name</Text>
              <Text style={styles.mono}>
                {name.length}/{NAME_MAX}
              </Text>
            </View>
            <TextInput
              value={name}
              onChangeText={(v) => setName(v.slice(0, NAME_MAX))}
              placeholder="e.g., Chanderi Cotton Kurta Set"
              placeholderTextColor={Brand.onSurfaceVariant}
              style={styles.input}
              maxLength={NAME_MAX}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.label}>Color</Text>
              <View style={styles.selectedColorChip}>
                <ColorSwatch swatch={selectedColor.swatch} size={12} />
                <Text style={styles.selectedColorName}>{selectedColor.name}</Text>
              </View>
            </View>

            <View style={styles.quickPicks} accessibilityRole="radiogroup">
              {TEXTILE_COLOR_QUICK_PICKS.map((color) => {
                const selected = color.name === selectedColor.name;
                return (
                  <Pressable
                    key={color.name}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={color.name}
                    onPress={() => selectColor(color)}
                    style={[styles.swatchHit, selected && styles.swatchHitSelected]}>
                    <ColorSwatch swatch={color.swatch} size={22} />
                  </Pressable>
                );
              })}
              <Pressable
                style={styles.allColorsBtn}
                onPress={openColorSheet}
                accessibilityLabel="Browse all 30 colors">
                <Text style={styles.allColorsLabel}>All</Text>
                <MaterialIcons name="palette" size={13} color={Brand.onSurface} />
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.publishBtn,
            (pressed || publishing) && styles.publishPressed,
          ]}
          disabled={publishing}
          onPress={onPublish}>
          <Text style={styles.publishLabel}>
            {publishing ? 'Uploading…' : 'Publish product'}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={colorSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setColorSheetOpen(false)}>
        <Pressable style={styles.sheetScrim} onPress={() => setColorSheetOpen(false)}>
          <Pressable
            style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 16) }]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select color</Text>
              <Pressable
                style={styles.sheetClose}
                onPress={() => setColorSheetOpen(false)}
                accessibilityLabel="Close color picker">
                <MaterialIcons name="close" size={18} color={Brand.onSurface} />
              </Pressable>
            </View>

            <View style={styles.colorSearchWrap}>
              <MaterialIcons
                name="search"
                size={18}
                color={Brand.onSurfaceVariant}
                style={styles.colorSearchIcon}
              />
              <TextInput
                value={colorQuery}
                onChangeText={setColorQuery}
                placeholder="Search color..."
                placeholderTextColor={Brand.onSurfaceVariant}
                style={styles.colorSearchInput}
              />
            </View>

            <ScrollView
              style={styles.colorGridScroll}
              contentContainerStyle={styles.colorGrid}
              keyboardShouldPersistTaps="handled">
              {filteredColors.map((color) => {
                const selected = color.name === selectedColor.name;
                return (
                  <Pressable
                    key={color.name}
                    onPress={() => {
                      selectColor(color);
                      setColorSheetOpen(false);
                    }}
                    style={[styles.colorCell, selected && styles.colorCellSelected]}>
                    <ColorSwatch swatch={color.swatch} size={28} />
                    <Text style={styles.colorCellName}>{color.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Brand.outlineVariant,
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
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  section: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  photoStrip: { gap: 10, paddingVertical: 4 },
  photoItem: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
  },
  photoCover: { borderColor: Brand.primary },
  coverTag: {
    position: 'absolute',
    left: 5,
    bottom: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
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
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 9999,
    backgroundColor: Brand.inverseSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhoto: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Brand.outline,
    backgroundColor: Brand.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addPhotoLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 11,
    fontWeight: '700',
    color: Brand.onSurfaceVariant,
  },
  hint: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.onSurfaceVariant,
  },
  card: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: Brand.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    gap: 16,
  },
  field: { gap: 8 },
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
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockedText: {
    fontFamily: BrandFonts.label,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.onSurfaceVariant,
  },
  lockedInput: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Brand.surfaceContainer,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    justifyContent: 'center',
  },
  lockedInputText: {
    fontFamily: BrandFonts.body,
    fontSize: 16,
    color: Brand.onSurfaceVariant,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Brand.surface,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    fontFamily: BrandFonts.body,
    fontSize: 16,
    color: Brand.onSurface,
  },
  selectedColorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
    backgroundColor: Brand.surfaceContainer,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
  },
  selectedColorName: {
    fontFamily: BrandFonts.label,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  quickPicks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  swatchHit: {
    padding: 2,
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchHitSelected: {
    borderColor: Brand.primary,
  },
  allColorsBtn: {
    height: 26,
    paddingHorizontal: 10,
    marginLeft: 'auto',
    borderRadius: 9999,
    backgroundColor: Brand.surfaceContainer,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 0,
  },
  allColorsLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 11,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Brand.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: Brand.surface,
  },
  publishBtn: {
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishPressed: {
    backgroundColor: Brand.primaryContainer,
    transform: [{ scale: 0.99 }],
  },
  publishLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  sheetScrim: {
    flex: 1,
    backgroundColor: 'rgba(28, 28, 24, 0.4)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheetCard: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '75%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: Brand.surfaceContainerLowest,
    borderTopWidth: 1,
    borderColor: Brand.outlineVariant,
    paddingTop: 12,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  sheetTitle: {
    fontFamily: BrandFonts.display,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  sheetClose: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    backgroundColor: Brand.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSearchWrap: {
    marginHorizontal: 16,
    position: 'relative',
    justifyContent: 'center',
  },
  colorSearchIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  colorSearchInput: {
    minHeight: 40,
    paddingLeft: 36,
    paddingRight: 12,
    borderRadius: 8,
    backgroundColor: Brand.surface,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    fontFamily: BrandFonts.body,
    fontSize: 14,
    color: Brand.onSurface,
  },
  colorGridScroll: {
    flexGrow: 0,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  colorCell: {
    width: '31%',
    flexGrow: 1,
    minWidth: 96,
    maxWidth: '33%',
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surface,
    alignItems: 'center',
    gap: 6,
  },
  colorCellSelected: {
    borderColor: Brand.primary,
    backgroundColor: Brand.surfaceContainer,
  },
  colorCellName: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.onSurface,
    textAlign: 'center',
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
