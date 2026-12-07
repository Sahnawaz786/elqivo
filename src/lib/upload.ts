import { Platform } from 'react-native';

import { apiFetch } from '@/lib/api';

export type UploadablePhoto =
  | string
  | {
      uri: string;
      mimeType?: string | null;
    };

function guessContentType(uri: string, mimeType?: string | null) {
  if (mimeType && mimeType.startsWith('image/')) return mimeType;
  const lower = uri.toLowerCase();
  if (lower.includes('.png')) return 'image/png';
  if (lower.includes('.webp')) return 'image/webp';
  if (lower.includes('.heic') || lower.includes('.heif')) return 'image/heic';
  return 'image/jpeg';
}

function normalizePhoto(photo: UploadablePhoto) {
  if (typeof photo === 'string') {
    return { uri: photo, contentType: guessContentType(photo) };
  }
  return {
    uri: photo.uri,
    contentType: guessContentType(photo.uri, photo.mimeType),
  };
}

function readUriAsBase64(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    return fetch(uri)
      .then((res) => res.blob())
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result ?? '');
              const base64 = result.includes(',') ? result.split(',')[1] : result;
              if (!base64) reject(new Error('Image file could not be read'));
              else resolve(base64);
            };
            reader.onerror = () => reject(new Error('Image file could not be read'));
            reader.readAsDataURL(blob);
          }),
      );
  }

  // React Native: XHR can read file:// and content:// URIs
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result ?? '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        if (!base64) reject(new Error('Image file could not be read'));
        else resolve(base64);
      };
      reader.onerror = () => reject(new Error('Image file could not be read'));
      reader.readAsDataURL(xhr.response);
    };
    xhr.onerror = () => reject(new Error('Image file could not be read'));
    xhr.responseType = 'blob';
    xhr.open('GET', uri);
    xhr.send();
  });
}

export async function uploadImageUri(uri: string, contentType = 'image/jpeg') {
  const data = await readUriAsBase64(uri);
  if (data.length < 100) {
    throw new Error('Image file could not be read');
  }

  const result = await apiFetch<{ publicUrl: string }>('/uploads', {
    method: 'POST',
    body: JSON.stringify({ contentType, data }),
  });

  return result.publicUrl;
}

export async function uploadLocalPhotos(sources: Array<UploadablePhoto | number>) {
  const urls: string[] = [];
  for (const source of sources) {
    if (typeof source === 'number') {
      throw new Error('Bundled demo images cannot be uploaded — pick camera/gallery photos');
    }

    const photo = normalizePhoto(source);
    if (photo.uri.startsWith('http://') || photo.uri.startsWith('https://')) {
      urls.push(photo.uri);
      continue;
    }

    urls.push(await uploadImageUri(photo.uri, photo.contentType));
  }
  return urls;
}
