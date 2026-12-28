import { Category, Prisma } from '@prisma/client';
import * as categoryRepository from '../repositories/category.repository';
import { AppError } from '../utils/appError';
import { CreateCategoryInput, UpdateCategoryInput } from '../validators/schemas';

/**
 * Mengambil daftar seluruh kategori milik pengguna yang sedang aktif.
 */
export const getCategories = async (userId: string): Promise<Category[]> => {
  return categoryRepository.findCategoriesByUserId(userId);
};

/**
 * Membuat kategori baru milik pengguna aktif.
 * Jika nama kategori sudah ada untuk user yang sama (Prisma P2002), lempar 409 Conflict.
 */
export const createCategory = async (
  userId: string,
  input: CreateCategoryInput
): Promise<Category> => {
  try {
    return await categoryRepository.createCategory({
      userId,
      name: input.name,
      color: input.color,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'Nama kategori sudah digunakan');
    }
    throw error;
  }
};

/**
 * Memperbarui kategori dengan validasi anti-IDOR:
 * 404 jika kategori tidak ditemukan, 403 jika kategori milik pengguna lain.
 */
export const updateCategory = async (
  userId: string,
  categoryId: string,
  input: UpdateCategoryInput
): Promise<Category> => {
  const existingCategory = await categoryRepository.findCategoryById(categoryId);
  if (!existingCategory) {
    throw new AppError(404, 'Kategori tidak ditemukan');
  }

  // Pengecekan kepemilikan resource (anti-IDOR)
  if (existingCategory.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki izin untuk mengubah kategori ini');
  }

  try {
    return await categoryRepository.updateCategory(categoryId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'Nama kategori sudah digunakan');
    }
    throw error;
  }
};

/**
 * Menghapus kategori dengan validasi anti-IDOR:
 * 404 jika tidak ditemukan, 403 jika milik pengguna lain.
 */
export const deleteCategory = async (userId: string, categoryId: string): Promise<void> => {
  const existingCategory = await categoryRepository.findCategoryById(categoryId);
  if (!existingCategory) {
    throw new AppError(404, 'Kategori tidak ditemukan');
  }

  // Pengecekan kepemilikan resource (anti-IDOR)
  if (existingCategory.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki izin untuk menghapus kategori ini');
  }

  await categoryRepository.deleteCategory(categoryId);
};
