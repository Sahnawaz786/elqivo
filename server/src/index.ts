import { networkInterfaces } from 'node:os';

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';

import { requireAuth, signToken, verifyPassword, type AuthUser } from './auth.js';
import { prisma } from './db.js';
import { env } from './env.js';
import { createPresignedUpload, uploadObject } from './r2.js';

type Variables = { user: AuthUser };

const app = new Hono<{ Variables: Variables }>();

app.use(
  '*',
  cors({
    origin: '*',
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);

app.get('/health', (c) => c.json({ ok: true }));

app.post('/auth/login', async (c) => {
  const body = z
    .object({
      email: z.string().email(),
      password: z.string().min(1),
    })
    .safeParse(await c.req.json());

  if (!body.success) return c.json({ error: 'Invalid email or password' }, 400);

  const user = await prisma.user.findUnique({
    where: { email: body.data.email.trim().toLowerCase() },
  });
  if (!user || !(await verifyPassword(body.data.password, user.passwordHash))) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    role: user.role,
    shopName: user.shopName,
  };

  return c.json({
    token: signToken(authUser),
    user: authUser,
  });
});

app.get('/auth/me', requireAuth, (c) => c.json({ user: c.get('user') }));

app.post('/uploads/presign', requireAuth, async (c) => {
  const body = z
    .object({ contentType: z.string().min(1) })
    .safeParse(await c.req.json());
  if (!body.success) return c.json({ error: 'contentType required' }, 400);

  try {
    const user = c.get('user');
    const result = await createPresignedUpload({
      contentType: body.data.contentType,
      ownerId: user.id,
    });
    return c.json(result);
  } catch (error) {
    return c.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      400,
    );
  }
});

// ponytail: RN FormData to LAN is flaky — accept base64 JSON instead (same path as login)
app.post('/uploads', requireAuth, async (c) => {
  try {
    const body = z
      .object({
        contentType: z.string().min(1),
        data: z.string().min(1),
      })
      .safeParse(await c.req.json());
    if (!body.success) return c.json({ error: 'contentType and data required' }, 400);

    const raw = body.data.data.includes(',')
      ? body.data.data.slice(body.data.data.indexOf(',') + 1)
      : body.data.data;
    const bytes = Buffer.from(raw, 'base64');
    const user = c.get('user');
    const result = await uploadObject({
      ownerId: user.id,
      contentType: body.data.contentType,
      body: bytes,
    });
    return c.json(result);
  } catch (error) {
    return c.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      400,
    );
  }
});

function makeSlug(name: string) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${base || 'product'}-${Date.now().toString(36)}`;
}

function makeQrCode() {
  return `G-${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
}

async function makeUniqueQrCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const qrCode = makeQrCode();
    const existing = await prisma.product.findUnique({ where: { qrCode } });
    if (!existing) return qrCode;
  }
  return `G-${Date.now().toString().slice(-8)}`;
}

function asUrlList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function serializeProduct(product: {
  id: string;
  name: string;
  clothType: string | null;
  categoryLabel: string | null;
  description: string | null;
  availability: string;
  imageUrls: unknown;
  publicSlug: string;
  qrCode: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  const imageUrls = asUrlList(product.imageUrls);
  return {
    id: product.id,
    name: product.name,
    category: product.clothType ?? 'Cotton',
    categoryLabel: product.categoryLabel ?? product.clothType ?? 'Cotton',
    description: product.description ?? '',
    availability: product.availability,
    imageUrls,
    image: imageUrls[0] ?? null,
    images: imageUrls,
    publicSlug: product.publicSlug,
    qrCode: product.qrCode,
    // QR encodes the certificate serial URL so each product/serial has a unique code.
    publicUrl: `${env.PUBLIC_WEB_URL.replace(/\/$/, '')}/v/${encodeURIComponent(product.qrCode)}`,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

const productBody = z.object({
  name: z.string().trim().min(1).max(80),
  clothType: z.enum(['Silk', 'Cotton', 'Linen', 'Georgette']).optional(),
  categoryLabel: z.string().trim().max(40).optional(),
  description: z.string().trim().max(2000).optional(),
  availability: z.enum(['In stock', 'Low stock', 'Made to order']).optional(),
  imageUrls: z.array(z.string().url()).min(1).max(4),
});

app.get('/products', requireAuth, async (c) => {
  const user = c.get('user');
  const products = await prisma.product.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: 'desc' },
  });
  return c.json({ products: products.map(serializeProduct) });
});

app.get('/products/:id', requireAuth, async (c) => {
  const user = c.get('user');
  const product = await prisma.product.findFirst({
    where: { id: c.req.param('id'), ownerId: user.id },
  });
  if (!product) return c.json({ error: 'Product not found' }, 404);
  return c.json({ product: serializeProduct(product) });
});

app.post('/products', requireAuth, async (c) => {
  const parsed = productBody.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: 'Invalid product', details: parsed.error.flatten() }, 400);
  }

  const user = c.get('user');
  const clothType = parsed.data.clothType ?? 'Cotton';
  const product = await prisma.product.create({
    data: {
      ownerId: user.id,
      name: parsed.data.name,
      clothType,
      categoryLabel: parsed.data.categoryLabel ?? clothType,
      description: parsed.data.description ?? '',
      availability: parsed.data.availability ?? 'In stock',
      imageUrls: parsed.data.imageUrls,
      publicSlug: makeSlug(parsed.data.name),
      qrCode: await makeUniqueQrCode(),
    },
  });

  return c.json({ product: serializeProduct(product) }, 201);
});

app.post('/products/:id/regenerate-qr', requireAuth, async (c) => {
  const user = c.get('user');
  const existing = await prisma.product.findFirst({
    where: { id: c.req.param('id'), ownerId: user.id },
  });
  if (!existing) return c.json({ error: 'Product not found' }, 404);

  const product = await prisma.product.update({
    where: { id: existing.id },
    data: {
      qrCode: await makeUniqueQrCode(),
      // Keep publicSlug stable for old /p/ links; QR uses /v/{qrCode}.
    },
  });

  return c.json({ product: serializeProduct(product) });
});

app.patch('/products/:id', requireAuth, async (c) => {
  const parsed = productBody.partial().extend({
    imageUrls: z.array(z.string().url()).min(1).max(4).optional(),
  }).safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: 'Invalid product', details: parsed.error.flatten() }, 400);
  }

  const user = c.get('user');
  const existing = await prisma.product.findFirst({
    where: { id: c.req.param('id'), ownerId: user.id },
  });
  if (!existing) return c.json({ error: 'Product not found' }, 404);

  const product = await prisma.product.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.name != null ? { name: parsed.data.name } : null),
      ...(parsed.data.clothType != null
        ? {
            clothType: parsed.data.clothType,
            categoryLabel: parsed.data.categoryLabel ?? parsed.data.clothType,
          }
        : null),
      ...(parsed.data.categoryLabel != null
        ? { categoryLabel: parsed.data.categoryLabel }
        : null),
      ...(parsed.data.description != null
        ? { description: parsed.data.description }
        : null),
      ...(parsed.data.availability != null
        ? { availability: parsed.data.availability }
        : null),
      ...(parsed.data.imageUrls != null ? { imageUrls: parsed.data.imageUrls } : null),
    },
  });

  return c.json({ product: serializeProduct(product) });
});

app.delete('/products/:id', requireAuth, async (c) => {
  const user = c.get('user');
  const existing = await prisma.product.findFirst({
    where: { id: c.req.param('id'), ownerId: user.id },
  });
  if (!existing) return c.json({ error: 'Product not found' }, 404);
  await prisma.product.delete({ where: { id: existing.id } });
  return c.json({ ok: true });
});

function productPublicHtml(product: {
  name: string;
  clothType: string | null;
  categoryLabel: string | null;
  description: string | null;
  availability: string;
  imageUrls: unknown;
  qrCode: string;
}) {
  const images = asUrlList(product.imageUrls)
    .map((url) => `<img src="${url}" alt="${escapeHtml(product.name)}" />`)
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(product.name)} · Rahul Textile</title>
  <style>
    body { font-family: Georgia, serif; margin: 0; background: #FDF9F3; color: #1C1C18; }
    main { max-width: 720px; margin: 0 auto; padding: 24px 16px 48px; }
    h1 { font-size: 2rem; margin: 8px 0; }
    .meta { color: #55423D; margin-bottom: 16px; }
    .gallery { display: grid; gap: 12px; }
    img { width: 100%; border-radius: 12px; border: 1px solid #DCC1B9; }
    .chip { display: inline-block; background: #F9DCD4; border-radius: 999px; padding: 4px 10px; font-size: 0.85rem; margin-right: 8px; }
  </style>
</head>
<body>
  <main>
    <div>
      <span class="chip">${escapeHtml(product.categoryLabel ?? product.clothType ?? 'Fabric')}</span>
      <span class="chip">${escapeHtml(product.availability)}</span>
    </div>
    <h1>${escapeHtml(product.name)}</h1>
    <p class="meta">${escapeHtml(product.qrCode)} · Rahul Textile</p>
    <p>${escapeHtml(product.description ?? '')}</p>
    <div class="gallery">${images}</div>
  </main>
</body>
</html>`;
}

app.get('/public/products/:slug', async (c) => {
  const product = await prisma.product.findUnique({
    where: { publicSlug: c.req.param('slug') },
  });
  if (!product) return c.json({ error: 'Product not found' }, 404);
  return c.json({ product: serializeProduct(product) });
});

app.get('/p/:slug', async (c) => {
  const product = await prisma.product.findUnique({
    where: { publicSlug: c.req.param('slug') },
  });
  if (!product) return c.text('Product not found', 404);
  return c.html(productPublicHtml(product));
});

app.get('/v/:qrCode', async (c) => {
  const product = await prisma.product.findUnique({
    where: { qrCode: decodeURIComponent(c.req.param('qrCode')) },
  });
  if (!product) return c.text('Certificate not found', 404);
  return c.html(productPublicHtml(product));
});

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function lanIpv4() {
  for (const entries of Object.values(networkInterfaces())) {
    for (const net of entries ?? []) {
      const v4 = net.family === 'IPv4' || net.family === 4;
      if (v4 && !net.internal) return net.address;
    }
  }
  return null;
}

serve({ fetch: app.fetch, port: env.PORT, hostname: '0.0.0.0' }, (info) => {
  const lan = lanIpv4();
  console.log(
    `ELQIVO API on http://0.0.0.0:${info.port}` +
      (lan ? ` (LAN: http://${lan}:${info.port})` : ''),
  );
});
