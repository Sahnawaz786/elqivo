import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ColorSwatch } from '@/components/ColorSwatch';
import { Brand, BrandFonts } from '@/constants/brand';
import { TEXTILE_COLORS } from '@/constants/textile-colors';
import {
  fetchProduct,
  photoSource,
  regenerateProductQr,
  useProduct,
} from '@/data/demo-products';
import { downloadSilkMarkPdf } from '@/utils/generateSilkMarkPDF';
import { productToCertificate } from '@/utils/productCertificate';

type SliderHandle = {
  scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void;
};

/**
 * Stitch: Product Details — Rahul Textile
 */
export default function ProductDetailsScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = String(id ?? '');
  const product = useProduct(productId);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [gallerySize, setGallerySize] = useState({ width: 0, height: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [loading, setLoading] = useState(!product);
  const [pdfBusy, setPdfBusy] = useState(false);
  const sliderRef = useRef<SliderHandle | null>(null);

  useEffect(() => {
    if (!productId) return;
    let alive = true;
    fetchProduct(productId)
      .catch((error) => {
        if (!alive) return;
        setToast(error instanceof Error ? error.message : 'Failed to load product');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [productId]);

  if (!product) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.missing}>
          {loading ? 'Loading product…' : 'Product not found'}
        </Text>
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

  const onDownloadPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      // Always refresh so PDF uses the latest serial + verification URL.
      const latest = await fetchProduct(product.id);
      await downloadSilkMarkPdf([productToCertificate(latest)]);
      showToast('Silk Mark PDF ready — use the share sheet to save');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'PDF generation failed';
      console.error('Silk Mark PDF failed:', error);
      Alert.alert('Could not create PDF', message);
    } finally {
      setPdfBusy(false);
    }
  };

  const onRegenerateQr = async () => {
    if (pdfBusy) return;
    try {
      const next = await regenerateProductQr(product.id);
      showToast(`New certificate: ${next.qrCode}`);
    } catch (error) {
      Alert.alert(
        'Could not regenerate QR',
        error instanceof Error ? error.message : 'Please try again',
      );
    }
  };

  const images = product.images.length ? product.images : product.image ? [product.image] : [];
  const activeIndex = images.length ? Math.min(galleryIndex, images.length - 1) : 0;
  const verificationUrl = product.publicUrl?.trim() ?? '';
  const productColor =
    TEXTILE_COLORS.find(
      (c) => c.name.toLowerCase() === product.categoryLabel.trim().toLowerCase(),
    ) ?? null;

  const scrollToIndex = (index: number) => {
    setGalleryIndex(index);
    if (gallerySize.width > 0) {
      sliderRef.current?.scrollTo({ x: index * gallerySize.width, animated: true });
    }
  };

  const onSliderScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (gallerySize.width <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / gallerySize.width);
    setGalleryIndex(Math.max(0, Math.min(next, images.length - 1)));
  };

  if (showPdfPreview) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable style={styles.iconBtn} onPress={() => setShowPdfPreview(false)}>
              <MaterialIcons name="arrow-back" size={20} color={Brand.onSurface} />
            </Pressable>
            <View>
              <Text style={styles.title}>Tag PDF preview</Text>
              <Text style={styles.subtitle}>Rahul Textile</Text>
            </View>
          </View>
          <Pressable style={styles.iconBtn} onPress={() => setShowPdfPreview(false)}>
            <MaterialIcons name="close" size={20} color={Brand.onSurface} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.pdfBody}>
          <View style={styles.tagCard}>
            <Text style={styles.tagBanner}>SILK MARK</Text>
            <Text style={styles.tagAssurance}>Your Assurance of Pure Silk</Text>
            <View style={styles.tagMeta}>
              <Text style={styles.label}>SMOI, Central Silk Board</Text>
              <Text style={styles.hint}>Ministry of Textiles</Text>
              <Text style={styles.hint}>Govt. of India</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.qrRow}>
              <Text style={styles.qrCodeVertical}>{product.qrCode}</Text>
              <View style={styles.qrBoxLarge}>
                {verificationUrl ? (
                  <QRCode
                    key={verificationUrl}
                    value={verificationUrl}
                    size={120}
                    backgroundColor="#FFFFFF"
                    color="#000000"
                    ecl="M"
                  />
                ) : (
                  <MaterialIcons name="qr-code-2" size={96} color={Brand.onSurface} />
                )}
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable style={styles.secondaryBtn} onPress={() => setShowPdfPreview(false)}>
            <Text style={styles.secondaryLabel}>Close</Text>
          </Pressable>
          <Pressable
            style={[styles.primaryBtn, pdfBusy && styles.btnDisabled]}
            disabled={pdfBusy}
            onPress={async () => {
              await onDownloadPdf();
              setShowPdfPreview(false);
            }}>
            {pdfBusy ? (
              <ActivityIndicator color={Brand.onPrimary} />
            ) : (
              <MaterialIcons name="download" size={18} color={Brand.onPrimary} />
            )}
            <Text style={styles.primaryLabel}>{pdfBusy ? 'Generating…' : 'Save PDF'}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.back()}
            accessibilityLabel="Go back to catalog">
            <MaterialIcons name="arrow-back" size={20} color={Brand.onSurface} />
          </Pressable>
          <View>
            <Text style={styles.title}>Product details</Text>
            <Text style={styles.subtitle}>Rahul Textile</Text>
          </View>
        </View>
        <Pressable
          style={styles.iconBtn}
          onPress={() =>
            showToast(product.publicUrl ? `Link: ${product.publicUrl}` : 'Share link ready')
          }>
          <MaterialIcons name="share" size={20} color={Brand.onSurface} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.gallery}>
          <View style={styles.hero}>
            <ScrollView
              ref={(node) => {
                sliderRef.current = node;
              }}
              horizontal
              pagingEnabled
              nestedScrollEnabled
              bounces={false}
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              onMomentumScrollEnd={onSliderScrollEnd}
              onLayout={(event) => {
                // Measure the slider itself (inside the border), not the hero frame —
                // otherwise page width is 2px too wide and slides look misaligned.
                const { width, height } = event.nativeEvent.layout;
                if (
                  width > 0 &&
                  height > 0 &&
                  (width !== gallerySize.width || height !== gallerySize.height)
                ) {
                  setGallerySize({ width, height });
                  requestAnimationFrame(() => {
                    sliderRef.current?.scrollTo({
                      x: activeIndex * width,
                      animated: false,
                    });
                  });
                }
              }}
              style={styles.heroSlider}>
              {gallerySize.width > 0
                ? (images.length ? images : ['']).map((img, index) => (
                    <View
                      key={`${index}-${String(img)}`}
                      style={{ width: gallerySize.width, height: gallerySize.height }}>
                      {img ? (
                        <Image
                          source={photoSource(img)}
                          style={styles.heroImage}
                          contentFit="contain"
                          contentPosition="center"
                        />
                      ) : (
                        <View style={[styles.heroImage, styles.heroEmpty]} />
                      )}
                    </View>
                  ))
                : null}
            </ScrollView>
            <View style={styles.galleryCounter} pointerEvents="none">
              <Text style={styles.galleryCounterText}>
                {images.length ? `${activeIndex + 1} / ${images.length}` : '0 / 0'}
              </Text>
            </View>
          </View>

          {images.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbs}>
              {images.map((img, index) => (
                <Pressable
                  key={`thumb-${index}-${String(img)}`}
                  onPress={() => scrollToIndex(index)}
                  style={[
                    styles.thumb,
                    index === activeIndex ? styles.thumbActive : styles.thumbIdle,
                  ]}>
                  <Image
                    source={photoSource(img)}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>

        <View style={styles.overview}>
          <View style={styles.chipRow}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{product.categoryLabel}</Text>
            </View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{product.availability}</Text>
            </View>
          </View>
          <Text style={styles.productTitle}>{product.name}</Text>
          {product.description ? (
            <Text style={styles.description}>{product.description}</Text>
          ) : null}
        </View>

        <View style={styles.qrCard}>
          <View style={styles.qrHeader}>
            <Text style={styles.label}>Unique QR code</Text>
            <Pressable style={styles.regenBtn} onPress={onRegenerateQr}>
              <MaterialIcons name="refresh" size={16} color={Brand.onSurface} />
              <Text style={styles.regenLabel}>Regenerate</Text>
            </Pressable>
          </View>

          <View style={styles.qrBox}>
            {verificationUrl ? (
              <QRCode
                key={verificationUrl}
                value={verificationUrl}
                size={88}
                backgroundColor="#FFFFFF"
                color="#000000"
                ecl="M"
              />
            ) : (
              <MaterialIcons name="qr-code-2" size={72} color={Brand.onSurface} />
            )}
          </View>

          <View style={styles.qrDetails}>
            <Text style={styles.qrProductName}>{product.name}</Text>
            <View style={styles.qrColorRow}>
              {productColor ? (
                <ColorSwatch swatch={productColor.swatch} size={18} />
              ) : (
                <View style={styles.qrColorFallback} />
              )}
              <Text style={styles.qrColorName}>
                {productColor?.name ?? product.categoryLabel}
              </Text>
            </View>
            <Text style={styles.qrCode}>{product.qrCode}</Text>
            <Text style={styles.hint}>
              Scan QR to open the Silk Mark verification page.
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footerCol, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.push(`/product/edit/${product.id}`)}>
          <MaterialIcons name="edit" size={18} color={Brand.onPrimary} />
          <Text style={styles.primaryLabel}>Edit product</Text>
        </Pressable>
        <Pressable
          style={[styles.secondaryBtnFull, pdfBusy && styles.btnDisabled]}
          disabled={pdfBusy}
          onPress={onDownloadPdf}>
          {pdfBusy ? (
            <ActivityIndicator color={Brand.onSurface} />
          ) : (
            <MaterialIcons name="picture-as-pdf" size={18} color={Brand.onSurface} />
          )}
          <Text style={styles.secondaryLabel}>
            {pdfBusy ? 'Generating PDF…' : 'Download PDF'}
          </Text>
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
  content: { padding: 16, gap: 16, paddingBottom: 28 },
  gallery: { gap: 8 },
  hero: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
  },
  heroSlider: {
    flex: 1,
    width: '100%',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  galleryCounter: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
    backgroundColor: Brand.inverseSurface,
  },
  galleryCounterText: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    color: Brand.inverseOnSurface,
  },
  heroEmpty: { backgroundColor: Brand.surfaceContainerLow },
  thumbs: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
  },
  thumbActive: { borderColor: Brand.primary, opacity: 1 },
  thumbIdle: { borderColor: Brand.outlineVariant, opacity: 0.75 },
  overview: { gap: 4 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
    backgroundColor: '#F9DCD4',
  },
  chipText: {
    fontFamily: BrandFonts.label,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.onSurfaceVariant,
  },
  productTitle: {
    fontFamily: BrandFonts.display,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  description: {
    fontFamily: BrandFonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.onSurfaceVariant,
  },
  qrCard: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: Brand.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    gap: 12,
  },
  qrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  regenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLow,
  },
  regenLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  qrBox: {
    alignSelf: 'center',
    width: 112,
    height: 112,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.surfaceContainerLowest,
  },
  qrBoxLarge: {
    width: 144,
    height: 144,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrDetails: {
    marginTop: 20,
    gap: 10,
    alignItems: 'center',
  },
  qrProductName: {
    fontFamily: BrandFonts.label,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: Brand.onSurface,
    textAlign: 'center',
  },
  qrColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrColorFallback: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainer,
  },
  qrColorName: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    fontWeight: '700',
    color: Brand.onSurfaceVariant,
  },
  qrCode: {
    fontFamily: BrandFonts.body,
    fontSize: 18,
    color: Brand.onSurface,
    textAlign: 'center',
  },
  qrCodeVertical: {
    fontFamily: BrandFonts.body,
    fontSize: 18,
    color: Brand.onSurface,
    transform: [{ rotate: '180deg' }],
  },
  hint: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.onSurfaceVariant,
  },
  footerCol: {
    borderTopWidth: 1,
    borderTopColor: Brand.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
    backgroundColor: Brand.surface,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Brand.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: Brand.surface,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: Brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  secondaryBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnFull: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  pdfBody: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  tagCard: {
    width: '100%',
    maxWidth: 296,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    backgroundColor: Brand.surfaceContainerLowest,
    padding: 24,
    alignItems: 'center',
    gap: 16,
  },
  tagBanner: {
    fontFamily: BrandFonts.display,
    fontSize: 22,
    fontWeight: '700',
    color: Brand.onPrimary,
    backgroundColor: Brand.primary,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    textAlign: 'center',
  },
  tagAssurance: {
    fontFamily: BrandFonts.display,
    fontSize: 16,
    fontStyle: 'italic',
    color: Brand.secondary,
    textAlign: 'center',
  },
  tagMeta: { alignItems: 'center', gap: 2 },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: Brand.outlineVariant,
  },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 120,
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
