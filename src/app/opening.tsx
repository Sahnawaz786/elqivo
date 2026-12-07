import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFonts } from '@/constants/brand';

/**
 * Stitch: Opening — Rahul Textile
 * Flow: Login → Opening → Catalog
 */
export default function OpeningScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image
        source={require('@/assets/images/opening-textile-hero.jpg')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessibilityLabel="Rich handloom silk and cotton fabrics in warm light"
      />

      <LinearGradient
        colors={[
          'rgba(20, 19, 16, 0.4)',
          'rgba(20, 19, 16, 0.65)',
          'rgba(20, 19, 16, 0.85)',
        ]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.top, { paddingTop: Math.max(insets.top, 24) }]}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Shop Owner Studio</Text>
        </View>
      </View>

      <View style={styles.center}>
        <View style={styles.hairline} />
        <Text style={styles.title}>Rahul Textile</Text>
        <Text style={styles.subtitle}>Handloom & Ethnic Fabrics</Text>
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          accessibilityRole="button"
          accessibilityLabel="Open store catalog"
          onPress={() => router.replace('/catalog')}>
          <Text style={styles.buttonLabel}>Open store catalog</Text>
          <MaterialIcons name="arrow-forward" size={20} color={Brand.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Brand.darkSurface,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  top: {
    zIndex: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(20, 19, 16, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(220, 193, 185, 0.4)',
  },
  pillText: {
    fontFamily: BrandFonts.label,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
    fontWeight: '700',
    color: Brand.inverseOnSurface,
  },
  center: {
    zIndex: 10,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  hairline: {
    width: 40,
    height: 2,
    borderRadius: 9999,
    backgroundColor: Brand.secondaryContainer,
  },
  title: {
    fontFamily: BrandFonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.25,
    fontWeight: '700',
    color: Brand.onPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: BrandFonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.inverseOnSurface,
    textAlign: 'center',
  },
  footer: {
    zIndex: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    alignItems: 'center',
  },
  button: {
    width: '100%',
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonPressed: {
    backgroundColor: Brand.primaryContainer,
    transform: [{ scale: 0.99 }],
  },
  buttonLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.2,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
});
