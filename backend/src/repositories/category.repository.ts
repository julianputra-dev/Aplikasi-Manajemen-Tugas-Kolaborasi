import { Category } from '@prisma/client';
import { prisma } from '../utils/prisma';

export interface CreateCategoryData {
  userId: string;
  name: string;
  color?: string | null;
}

export interface UpdateCategoryData {
  name?: string;
  color?: string | null;
}

/**
 * Mengambil seluruh kategori milik pengguna tertentu, diurutkan berdasarkan nama secara alfabetis.
 */
export const findCategoriesByUserId = async (userId: string): Promise<Category[]> => {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
  });
};

/**
 * Mencari satu kategori berdasarkan ID untuk kebutuhan pengecekan keberadaan dan kepemilikan (anti-IDOR).
 */
export const findCategoryById = async (id: string): Promise<Category | null> => {
  return prisma.category.findUnique({
    where: { id },
  });
};

/**
 * Menyimpan kategori baru milik pengguna ke tabel categories.
 */
export const createCategory = async (data: CreateCategoryData): Promise<Category> => {
  return prisma.category.create({
    data: {
      userId: data.userId,
      name: data.name,
      color: data.color ?? null,
    },
  });
};

/**
 * Memperbarui nama dan/atau warna kategori berdasarkan ID.
 */
export const updateCategory = async (
  id: string,
  data: UpdateCategoryData
): Promise<Category> => {
  return prisma.category.update({
    where: { id },
    data,
  });
};

/**
 * Menghapus kategori secara permanen.
 * Relasi pada tabel tasks menggunakan ON DELETE SET NULL sehingga tugas tetap aman.
 */
export const deleteCategory = async (id: string): Promise<Category> => {
  return prisma.category.delete({
    where: { id },
  });
};
