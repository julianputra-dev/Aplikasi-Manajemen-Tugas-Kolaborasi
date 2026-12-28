import { PrismaClient } from '@prisma/client';

// Menggunakan singleton PrismaClient agar koneksi ke pooler Supabase tetap hemat
// terutama saat proses hot-reload berlangsung di mode development.
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
