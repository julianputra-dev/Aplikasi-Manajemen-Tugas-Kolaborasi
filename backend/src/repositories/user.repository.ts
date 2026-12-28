import { User } from '@prisma/client';
import { prisma } from '../utils/prisma';

/**
 * Tipe data profil pengguna yang aman untuk dikembalikan ke klien (tanpa passwordHash).
 */
export interface SafeUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

// Seleksi kolom aman agar passwordHash tidak pernah bocor keluar dari repository
const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} as const;

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

/**
 * Mencari pengguna lengkap berdasarkan email (menyertakan passwordHash khusus untuk verifikasi login).
 */
export const findUserByEmail = async (email: string): Promise<User | null> => {
  return prisma.user.findUnique({
    where: { email },
  });
};

/**
 * Mencari profil pengguna berdasarkan ID tanpa menyertakan passwordHash.
 */
export const findUserById = async (id: string): Promise<SafeUser | null> => {
  return prisma.user.findUnique({
    where: { id },
    select: safeUserSelect,
  });
};

/**
 * Menyimpan pengguna baru ke tabel users dan mengembalikan data profil aman tanpa passwordHash.
 */
export const createUser = async (data: CreateUserData): Promise<SafeUser> => {
  return prisma.user.create({
    data,
    select: safeUserSelect,
  });
};
