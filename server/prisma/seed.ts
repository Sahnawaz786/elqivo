import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '../.env') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

async function main() {
  const email = 'rahultextile@gmail.com';
  const passwordHash = await bcrypt.hash('12345678', 10);

  const owner = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      shopName: 'Rahul Textile',
      role: 'OWNER',
    },
    create: {
      email,
      passwordHash,
      shopName: 'Rahul Textile',
      role: 'OWNER',
    },
  });

  console.log(`Seeded owner ${owner.email} (${owner.id})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
