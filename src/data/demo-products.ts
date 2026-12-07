import { useSyncExternalStore } from 'react';

import { apiFetch } from '@/lib/api';

export type ProductCategory = 'Silk' | 'Cotton' | 'Linen' | 'Georgette';
export type ProductAvailability = 'In stock' | 'Low stock' | 'Made to order';
export type PhotoSource = number | string;

export type DemoProduct = {
  id: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  description: string;
  qrCode: string;
  availability: ProductAvailability;
  image: PhotoSource;
  images: PhotoSource[];
  publicSlug?: string;
  publicUrl?: string;
};

export function photoSource(src: PhotoSource) {
  return typeof src === 'number' ? src : { uri: src };
}

type ApiProduct = {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  description: string;
  availability: string;
  imageUrls: string[];
  qrCode: string;
  publicSlug: string;
  publicUrl: string;
};

function fromApi(product: ApiProduct): DemoProduct {
  const images = product.imageUrls.length ? product.imageUrls : [];
  return {
    id: product.id,
    name: product.name,
    category: (product.category as ProductCategory) || 'Cotton',
    categoryLabel: product.categoryLabel || product.category || 'Cotton',
    description: product.description || '',
    qrCode: product.qrCode,
    availability: (product.availability as ProductAvailability) || 'In stock',
    image: images[0] ?? '',
    images,
    publicSlug: product.publicSlug,
    publicUrl: product.publicUrl,
  };
}

let products: DemoProduct[] = [];
let loading = false;
let error: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeProducts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProducts() {
  return products;
}

export function getProductsMeta() {
  return { loading, error };
}

export function getDemoProduct(id: string) {
  return products.find((p) => p.id === id);
}

export function useProducts() {
  return useSyncExternalStore(subscribeProducts, getProducts, getProducts);
}

export function useProduct(id: string) {
  const list = useProducts();
  return list.find((p) => p.id === id);
}

export async function refreshProducts() {
  loading = true;
  error = null;
  emit();
  try {
    const data = await apiFetch<{ products: ApiProduct[] }>('/products');
    products = data.products.map(fromApi);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to load products';
    throw err;
  } finally {
    loading = false;
    emit();
  }
}

export async function fetchProduct(id: string) {
  const data = await apiFetch<{ product: ApiProduct }>(`/products/${id}`);
  const next = fromApi(data.product);
  products = products.some((p) => p.id === id)
    ? products.map((p) => (p.id === id ? next : p))
    : [next, ...products];
  emit();
  return next;
}

/** Issue a new certificate serial + verification URL for this product. */
export async function regenerateProductQr(id: string) {
  const data = await apiFetch<{ product: ApiProduct }>(`/products/${id}/regenerate-qr`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  const next = fromApi(data.product);
  products = products.map((p) => (p.id === id ? next : p));
  emit();
  return next;
}

export type ProductImageInput =
  | PhotoSource
  | { uri: string; mimeType?: string | null };

export type ProductUpdate = {
  name?: string;
  availability?: ProductAvailability;
  images?: ProductImageInput[];
  description?: string;
  category?: ProductCategory;
  categoryLabel?: string;
};

export async function updateProduct(id: string, patch: ProductUpdate) {
  const { uploadLocalPhotos } = await import('@/lib/upload');
  const imageUrls = patch.images ? await uploadLocalPhotos(patch.images) : undefined;

  const data = await apiFetch<{ product: ApiProduct }>(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: patch.name,
      availability: patch.availability,
      description: patch.description,
      clothType: patch.category,
      categoryLabel: patch.categoryLabel,
      imageUrls,
    }),
  });

  const next = fromApi(data.product);
  products = products.map((p) => (p.id === id ? next : p));
  emit();
  return next;
}

export async function addProduct(input: {
  name: string;
  images: ProductImageInput[];
  category?: ProductCategory;
  categoryLabel?: string;
  description?: string;
  availability?: ProductAvailability;
}) {
  const { uploadLocalPhotos } = await import('@/lib/upload');
  const imageUrls = await uploadLocalPhotos(input.images);
  const clothType = input.category ?? 'Cotton';
  const data = await apiFetch<{ product: ApiProduct }>('/products', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      clothType,
      categoryLabel: input.categoryLabel ?? clothType,
      description: input.description ?? '',
      availability: input.availability ?? 'In stock',
      imageUrls,
    }),
  });

  const next = fromApi(data.product);
  products = [next, ...products];
  emit();
  return next;
}

export const CLOTH_FILTERS = ['All', 'Silk', 'Cotton', 'Linen', 'Georgette'] as const;
