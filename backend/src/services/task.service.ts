import { TaskStatus } from '@prisma/client';
import * as categoryRepository from '../repositories/category.repository';
import * as taskRepository from '../repositories/task.repository';
import { AppError } from '../utils/appError';
import { CreateTaskInput, TaskQueryInput, UpdateTaskInput } from '../validators/schemas';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedTasksResult {
  tasks: taskRepository.TaskWithCategory[];
  meta: PaginationMeta;
}

/**
 * Helper anti-IDOR untuk memastikan kategori yang dipilih pada tugas
 * benar-benar ada di database (404) dan dimiliki oleh pengguna aktif (403).
 */
const verifyCategoryOwnership = async (userId: string, categoryId: string): Promise<void> => {
  const category = await categoryRepository.findCategoryById(categoryId);
  if (!category) {
    throw new AppError(404, 'Kategori tidak ditemukan');
  }

  if (category.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki izin untuk menggunakan kategori ini');
  }
};

/**
 * Mengambil daftar tugas milik pengguna aktif beserta metadata pagination server-side.
 */
export const getTasks = async (
  userId: string,
  query: TaskQueryInput
): Promise<PaginatedTasksResult> => {
  const { tasks, totalItems } = await taskRepository.findTasks(userId, query);
  const totalPages = Math.ceil(totalItems / query.limit);

  return {
    tasks,
    meta: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
    },
  };
};

/**
 * Mengambil detail tugas beserta riwayat aktivitasnya dengan validasi anti-IDOR:
 * 404 jika tugas tidak ditemukan, 403 jika tugas milik pengguna lain.
 */
export const getTaskDetail = async (
  userId: string,
  taskId: string
): Promise<taskRepository.TaskWithDetails> => {
  const task = await taskRepository.findTaskByIdWithLogs(taskId);
  if (!task) {
    throw new AppError(404, 'Tugas tidak ditemukan');
  }

  // Pengecekan kepemilikan resource (anti-IDOR)
  if (task.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki izin untuk melihat tugas ini');
  }

  return task;
};

/**
 * Membuat tugas baru milik pengguna aktif sekaligus mencatat log CREATED.
 * Jika categoryId disertakan, pastikan kategori tersebut valid dan milik pengguna aktif.
 */
export const createTask = async (
  userId: string,
  input: CreateTaskInput
): Promise<taskRepository.TaskWithCategory> => {
  if (input.categoryId) {
    await verifyCategoryOwnership(userId, input.categoryId);
  }

  return taskRepository.createTaskWithLog(userId, {
    title: input.title,
    description: input.description ?? null,
    status: input.status,
    priority: input.priority,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    categoryId: input.categoryId ?? null,
  });
};

/**
 * Memperbarui tugas dengan validasi anti-IDOR (tugas maupun kategori tujuan).
 * Jika status berubah dari nilai sebelumnya, kirim informasi perubahan agar log STATUS_CHANGED tercatat.
 */
export const updateTask = async (
  userId: string,
  taskId: string,
  input: UpdateTaskInput
): Promise<taskRepository.TaskWithCategory> => {
  const existingTask = await taskRepository.findTaskById(taskId);
  if (!existingTask) {
    throw new AppError(404, 'Tugas tidak ditemukan');
  }

  // Pengecekan kepemilikan tugas (anti-IDOR)
  if (existingTask.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki izin untuk mengubah tugas ini');
  }

  // Jika pengguna memindahkan tugas ke kategori tertentu, pastikan kategori itu miliknya sendiri
  if (input.categoryId !== undefined && input.categoryId !== null) {
    await verifyCategoryOwnership(userId, input.categoryId);
  }

  // Deteksi perubahan status untuk pencatatan otomatis di tabel task_logs
  let statusChange: taskRepository.TaskStatusChange | undefined;
  if (input.status !== undefined && input.status !== existingTask.status) {
    statusChange = {
      previousStatus: existingTask.status as TaskStatus,
      newStatus: input.status as TaskStatus,
    };
  }

  const updateData: taskRepository.UpdateTaskRepoData = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.dueDate !== undefined
      ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
      : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
  };

  return taskRepository.updateTaskWithLog(taskId, userId, updateData, statusChange);
};

/**
 * Menghapus tugas secara permanen dengan validasi anti-IDOR:
 * 404 jika tugas tidak ada, 403 jika milik pengguna lain.
 */
export const deleteTask = async (userId: string, taskId: string): Promise<void> => {
  const existingTask = await taskRepository.findTaskById(taskId);
  if (!existingTask) {
    throw new AppError(404, 'Tugas tidak ditemukan');
  }

  // Pengecekan kepemilikan tugas (anti-IDOR)
  if (existingTask.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki izin untuk menghapus tugas ini');
  }

  await taskRepository.deleteTask(taskId);
};
