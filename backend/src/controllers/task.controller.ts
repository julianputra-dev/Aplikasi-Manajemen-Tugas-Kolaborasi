import { NextFunction, Request, Response } from 'express';
import * as taskService from '../services/task.service';
import { AppError } from '../utils/appError';
import {
  createTaskSchema,
  idParamSchema,
  taskQuerySchema,
  updateTaskSchema,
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
 * GET /api/tasks
 * Mengambil daftar tugas milik pengguna aktif dengan filter, search, sort, dan pagination server-side.
 */
export const getTasks = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const validatedQuery = taskQuerySchema.parse(req.query);

    const { tasks, meta } = await taskService.getTasks(userId, validatedQuery);

    res.status(200).json({
      success: true,
      data: tasks,
      meta,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tasks/:id
 * Mengambil detail satu tugas lengkap dengan daftar activity log (`logs`).
 */
export const getTaskDetail = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { id } = idParamSchema.parse(req.params);

    const task = await taskService.getTaskDetail(userId, id);

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tasks
 * Membuat tugas baru beserta log CREATED otomatis (201 Created).
 */
export const createTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const validatedInput = createTaskSchema.parse(req.body);

    const task = await taskService.createTask(userId, validatedInput);

    res.status(201).json({
      success: true,
      message: 'Tugas berhasil dibuat',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tasks/:id
 * Memperbarui data/status tugas (mencatat STATUS_CHANGED otomatis jika status berubah).
 */
export const updateTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { id } = idParamSchema.parse(req.params);
    const validatedInput = updateTaskSchema.parse(req.body);

    const task = await taskService.updateTask(userId, id, validatedInput);

    res.status(200).json({
      success: true,
      message: 'Tugas berhasil diperbarui',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tasks/:id
 * Menghapus tugas milik pengguna aktif secara permanen beserta riwayat log-nya.
 */
export const deleteTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { id } = idParamSchema.parse(req.params);

    await taskService.deleteTask(userId, id);

    res.status(200).json({
      success: true,
      message: 'Tugas berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};
