import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

import { env } from './env.js';

const s3 = new S3Client({
  region: 'auto',
  endpoint: env.R2_ENDPOINT.replace(/\/$/, ''),
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  },
  forcePathStyle: true,
});

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

export function assertImageContentType(contentType: string) {
  if (!ALLOWED.has(contentType)) {
    throw new Error('Only jpeg, png, webp, or heic images are allowed');
  }
}

export async function createPresignedUpload(input: {
  contentType: string;
  ownerId: string;
}) {
  assertImageContentType(input.contentType);
  const ext =
    input.contentType === 'image/png'
      ? 'png'
      : input.contentType === 'image/webp'
        ? 'webp'
        : input.contentType === 'image/heic' || input.contentType === 'image/heif'
          ? 'heic'
          : 'jpg';

  const key = `products/${input.ownerId}/${randomUUID()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: env.R2_PUBLIC_BUCKET,
    Key: key,
    ContentType: input.contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, {
    expiresIn: env.PRESIGN_TTL_SECONDS,
  });

  const publicUrl = `${env.PUBLIC_PHOTO_BASE_URL.replace(/\/$/, '')}/${key}`;
  return { key, uploadUrl, publicUrl, maxBytes: env.MAX_UPLOAD_BYTES };
}

function extensionFor(contentType: string) {
  if (contentType === 'image/png') return 'png';
  if (contentType === 'image/webp') return 'webp';
  if (contentType === 'image/heic' || contentType === 'image/heif') return 'heic';
  return 'jpg';
}

export async function uploadObject(input: {
  ownerId: string;
  contentType: string;
  body: Buffer;
}) {
  assertImageContentType(input.contentType);
  if (input.body.byteLength < 100) {
    throw new Error('Image file could not be read');
  }
  if (input.body.byteLength > env.MAX_UPLOAD_BYTES) {
    throw new Error('Image is larger than 10MB');
  }

  const key = `products/${input.ownerId}/${randomUUID()}.${extensionFor(input.contentType)}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: env.R2_PUBLIC_BUCKET,
      Key: key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );

  return {
    key,
    publicUrl: `${env.PUBLIC_PHOTO_BASE_URL.replace(/\/$/, '')}/${key}`,
  };
}
