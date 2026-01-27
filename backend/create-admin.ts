import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const connectionString = process.env.DATABASE_URL!;
const url = new URL(connectionString);
const pool = new pg.Pool({
  host: url.hostname,
  port: parseInt(url.port) || 5432,
  database: url.pathname.slice(1),
  user: url.username,
  password: decodeURIComponent(url.password),
  ssl: { rejectUnauthorized: false },
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 12);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@tagnearn.com' },
    update: {},
    create: {
      email: 'admin@tagnearn.com',
      password: hashedPassword,
      name: 'Admin User',
      username: 'admin',
      role: 'ADMIN',
      isVerified: true,
      isEmailVerified: true,
    },
  });
  
  console.log('✅ Admin created:', admin.email);
  console.log('🔑 Login: admin@tagnearn.com / admin123');
}

main()
  .then(() => { prisma.$disconnect(); pool.end(); })
  .catch((e) => { console.error(e); process.exit(1); });
