import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFonts } from '@/constants/brand';
import {
  photoSource,
  refreshProducts,
  useProducts,
  type DemoProduct,
} from '@/data/demo-products';

type ViewMode = 'grid' | 'list';

/**
 * Stitch: Catalog — Rahul Textile
 * Search, list/grid product browsing.
 */
export default function CatalogScreen() {
  const insets = useSafeAreaInsets();
  const allProducts = useProducts();
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  };

  useEffect(() => {
    let alive = true;
    refreshProducts()
      .catch((error) => {
        if (!alive) return;
        showToast(error instanceof Error ? error.message : 'Failed to load catalog');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const products = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    });
  }, [allProducts, query]);

  const renderItem = ({ item }: { item: DemoProduct }) => {
    const isList = viewMode === 'list';

    return (
      <Pressable
        style={[styles.card, isList ? styles.cardList : styles.cardGrid]}
        onPress={() =>
          router.push({ pathname: '/product/[id]', params: { id: item.id } })
        }>
        <View style={[styles.thumb, isList ? styles.thumbList : styles.thumbGrid]}>
          <Image
            source={photoSource(item.image)}
            style={styles.thumbImage}
            contentFit="cover"
            contentPosition="center"
            recyclingKey={String(item.image || item.id)}
            transition={160}
          />
        </View>
        <View style={[styles.cardBody, isList && styles.cardBodyList]}>
          <Text style={[styles.category, isList && styles.categoryList]}>
            {item.category}
          </Text>
          <Text
            style={[styles.productName, isList && styles.productNameList]}
            numberOfLines={2}>
            {item.name}
          </Text>
        </View>
        {isList ? (
          <MaterialIcons
            name="chevron-right"
            size={20}
            color={Brand.onSurfaceVariant}
            style={styles.chevron}
          />
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.storeIcon}>
            <MaterialIcons name="storefront" size={20} color={Brand.onPrimary} />
          </View>
          <View>
            <Text style={styles.storeTitle}>Rahul Textile</Text>
            <Text style={styles.storeSubtitle}>Store catalog</Text>
          </View>
        </View>
        <Pressable
          style={styles.addBtn}
          accessibilityRole="button"
          onPress={() => router.push('/product/add')}>
          <MaterialIcons name="add" size={18} color={Brand.onPrimary} />
          <Text style={styles.addBtnLabel}>Add product</Text>
        </Pressable>
      </View>

      <FlatList
        data={products}
        key={viewMode}
        keyExtractor={(item) => item.id}
        numColumns={viewMode === 'grid' ? 2 : 1}
        columnWrapperStyle={viewMode === 'grid' ? styles.gridRow : undefined}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 24 + Math.max(insets.bottom, 12) },
          viewMode === 'list' ? styles.listContentList : styles.listContentGrid,
        ]}
        ListHeaderComponent={
          <View style={styles.controls}>
            <View style={styles.searchWrap}>
              <MaterialIcons
                name="search"
                size={20}
                color={Brand.onSurfaceVariant}
                style={styles.searchIcon}
              />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search sarees, fabrics..."
                placeholderTextColor={Brand.onSurfaceVariant}
                style={styles.searchInput}
              />
            </View>

            <View style={styles.countRow}>
              <View style={styles.countLeft}>
                <Text style={styles.listedTitle}>Listed items</Text>
                <Text style={styles.countText}>
                  {products.length} product{products.length === 1 ? '' : 's'}
                </Text>
              </View>

              <View style={styles.viewToggle} accessibilityRole="tablist">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="List view"
                  accessibilityState={{ selected: viewMode === 'list' }}
                  onPress={() => setViewMode('list')}
                  style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]}>
                  <MaterialIcons
                    name="view-list"
                    size={18}
                    color={
                      viewMode === 'list' ? Brand.onPrimary : Brand.onSurfaceVariant
                    }
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Grid view"
                  accessibilityState={{ selected: viewMode === 'grid' }}
                  onPress={() => setViewMode('grid')}
                  style={[styles.viewBtn, viewMode === 'grid' && styles.viewBtnActive]}>
                  <MaterialIcons
                    name="grid-view"
                    size={18}
                    color={
                      viewMode === 'grid' ? Brand.onPrimary : Brand.onSurfaceVariant
                    }
                  />
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialIcons name="inventory-2" size={24} color={Brand.onSurfaceVariant} />
            <Text style={styles.emptyTitle}>
              {loading ? 'Loading products…' : 'No matching products'}
            </Text>
            {!loading ? (
              <Text style={styles.emptySubtitle}>
                Try another cloth type or clear your search.
              </Text>
            ) : null}
          </View>
        }
        renderItem={renderItem}
      />

      {toast ? (
        <View
          pointerEvents="none"
          style={[styles.toast, { bottom: 24 + Math.max(insets.bottom, 12) }]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Brand.surface,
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  storeIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeTitle: {
    fontFamily: BrandFonts.display,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  storeSubtitle: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.onSurfaceVariant,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Brand.primary,
  },
  addBtnLabel: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: Brand.onPrimary,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  listContentGrid: {
    gap: 10,
  },
  listContentList: {
    gap: 8,
  },
  controls: {
    gap: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  searchWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  searchInput: {
    minHeight: 48,
    paddingLeft: 40,
    paddingRight: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Brand.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    fontFamily: BrandFonts.body,
    fontSize: 14,
    color: Brand.onSurface,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  countLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  listedTitle: {
    fontFamily: BrandFonts.label,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  countText: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  viewToggle: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: 8,
    backgroundColor: Brand.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    flexShrink: 0,
  },
  viewBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBtnActive: {
    backgroundColor: Brand.primary,
  },
  gridRow: {
    gap: 10,
    marginBottom: 10,
  },
  card: {
    backgroundColor: Brand.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    borderRadius: 10,
    overflow: 'hidden',
  },
  cardGrid: {
    flex: 1,
  },
  cardList: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumb: {
    backgroundColor: Brand.surfaceContainerLow,
    overflow: 'hidden',
  },
  thumbGrid: {
    width: '100%',
    aspectRatio: 1,
  },
  thumbList: {
    width: 72,
    height: 72,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  cardBody: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  cardBodyList: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 0,
  },
  category: {
    fontFamily: BrandFonts.label,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: Brand.secondary,
  },
  categoryList: {
    fontSize: 12,
    lineHeight: 16,
  },
  productName: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: Brand.onSurface,
  },
  productNameList: {
    fontSize: 15,
    lineHeight: 22,
  },
  chevron: {
    marginRight: 12,
  },
  empty: {
    marginTop: 24,
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: Brand.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Brand.outlineVariant,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontFamily: BrandFonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.onSurface,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: BrandFonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Brand.onSurfaceVariant,
    textAlign: 'center',
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toastText: {
    fontFamily: BrandFonts.label,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: Brand.inverseOnSurface,
    backgroundColor: Brand.inverseSurface,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9999,
    textAlign: 'center',
  },
});
