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
  // Check existing admin
  const existing = await prisma.user.findUnique({ where: { email: 'admin@tagnearn.com' } });
  console.log('Existing admin:', existing ? 'Found' : 'Not found');
  
  if (existing) {
    // Update password
    const newHash = await bcrypt.hash('admin123', 12);
    await prisma.user.update({
      where: { email: 'admin@tagnearn.com' },
      data: { password: newHash }
    });
    console.log('✅ Password reset to: admin123');
  } else {
    // Create new admin
    const hash = await bcrypt.hash('admin123', 12);
    await prisma.user.create({
      data: {
        email: 'admin@tagnearn.com',
        password: hash,
        name: 'Admin User',
        username: 'admin',
        role: 'ADMIN',
        isVerified: true,
        isEmailVerified: true,
      }
    });
    console.log('✅ Admin created with password: admin123');
  }
  
  console.log('\n🔑 Login credentials:');
  console.log('   Email: admin@tagnearn.com');
  console.log('   Password: admin123');
}

main()
  // @ts-ignore - pool.end() exists on pg.Pool
  .then(async () => { await prisma.$disconnect(); await pool.end(); })
  .catch((e) => { console.error(e); process.exit(1); });
