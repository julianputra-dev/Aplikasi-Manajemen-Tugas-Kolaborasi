import { NextFunction, Request, Response } from 'express';
import * as categoryService from '../services/category.service';
import { AppError } from '../utils/appError';
import {
  createCategorySchema,
  idParamSchema,
  updateCategorySchema,
} from '../validators/schemas';

/**
 * Helper mengambil userId aktif yang sudah diverifikasi oleh authMiddleware.
 */
const getAuthenticatedUserId = (req: Request): string => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError(401, 'Tidak terautentikasi. Silakan login terlebih dahulu.');
  }
  return userId;
};

/**
 * GET /api/categories
 * Menampilkan daftar kategori milik pengguna yang sedang login.
 */
export const getCategories = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const categories = await categoryService.getCategories(userId);

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/categories
 * Membuat kategori baru untuk pengguna aktif (201 Created).
 */
export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const validatedInput = createCategorySchema.parse(req.body);

    const category = await categoryService.createCategory(userId, validatedInput);

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil dibuat',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/categories/:id
 * Memperbarui kategori milik pengguna aktif setelah validasi UUID dan kepemilikan.
 */
export const updateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { id } = idParamSchema.parse(req.params);
    const validatedInput = updateCategorySchema.parse(req.body);

    const category = await categoryService.updateCategory(userId, id, validatedInput);

    res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/categories/:id
 * Menghapus kategori milik pengguna aktif (tugas terkait otomatis categoryId = null).
 */
export const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { id } = idParamSchema.parse(req.params);

    await categoryService.deleteCategory(userId, id);

    res.status(200).json({
      success: true,
      message: 'Kategori berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};
