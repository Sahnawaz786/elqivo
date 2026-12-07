import bcrypt from 'bcryptjs';
import type { Context, Next } from 'hono';
import jwt from 'jsonwebtoken';

import { env } from './env.js';
import { prisma } from './db.js';

export type AuthUser = {
  id: string;
  email: string;
  role: 'OWNER' | 'ADMIN';
  shopName: string | null;
};

type JwtPayload = { sub: string; email: string; role: 'OWNER' | 'ADMIN' };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export function signToken(user: AuthUser) {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '30d' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}

export async function requireAuth(c: Context, next: Next) {
  const header = c.req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const payload = verifyToken(header.slice(7));
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return c.json({ error: 'Unauthorized' }, 401);
    c.set('user', {
      id: user.id,
      email: user.email,
      role: user.role,
      shopName: user.shopName,
    } satisfies AuthUser);
    await next();
  } catch {
    return c.json({ error: 'Unauthorized' }, 401);
  }
}
