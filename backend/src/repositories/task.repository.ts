import { Prisma, Task, TaskLogAction, TaskPriority, TaskStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { TaskQueryInput } from '../validators/schemas';

// Seleksi kolom kategori ringkas yang disertakan pada respons daftar dan detail tugas
const categorySummarySelect = {
  id: true,
  name: true,
  color: true,
} as const;

export type TaskWithCategory = Prisma.TaskGetPayload<{
  include: { category: { select: typeof categorySummarySelect } };
}>;

export type TaskWithDetails = Prisma.TaskGetPayload<{
  include: {
    category: { select: typeof categorySummarySelect };
    logs: true;
  };
}>;

export interface CreateTaskRepoData {
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  categoryId: string | null;
}

export interface UpdateTaskRepoData {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: Date | null;
  categoryId?: string | null;
}

export interface TaskStatusChange {
  previousStatus: TaskStatus;
  newStatus: TaskStatus;
}

/**
 * Mengambil daftar tugas milik pengguna aktif dengan dukungan:
 * - Server-side filtering (status, priority, categoryId)
 * - Pencarian judul case-insensitive (search)
 * - Sorting dinamis (dueDate, priority, createdAt)
 * - Pagination (skip, take, serta totalItems untuk perhitungan totalPages)
 */
export const findTasks = async (
  userId: string,
  query: TaskQueryInput
): Promise<{ tasks: TaskWithCategory[]; totalItems: number }> => {
  // Selalu batasi query berdasarkan userId agar data antar pengguna terisolasi
  const where: Prisma.TaskWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.search
      ? {
          title: {
            contains: query.search,
            mode: 'insensitive',
          },
        }
      : {}),
  };

  // Susun urutan pengurutan; tambahkan fallback createdAt desc agar urutan pagination stabil
  const orderBy: Prisma.TaskOrderByWithRelationInput[] =
    query.sortBy === 'createdAt'
      ? [{ createdAt: query.sortOrder }]
      : [{ [query.sortBy]: query.sortOrder }, { createdAt: 'desc' }];

  const skip = (query.page - 1) * query.limit;
  const take = query.limit;

  // Jalankan query daftar tugas dan penghitungan total secara paralel
  const [tasks, totalItems] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        category: {
          select: categorySummarySelect,
        },
      },
    }),
    prisma.task.count({ where }),
  ]);

  return { tasks, totalItems };
};

/**
 * Mengambil detail lengkap satu tugas beserta kategori dan riwayat aktivitas (task_logs)
 * yang diurutkan dari yang paling baru.
 */
export const findTaskByIdWithLogs = async (taskId: string): Promise<TaskWithDetails | null> => {
  return prisma.task.findUnique({
    where: { id: taskId },
    include: {
      category: {
        select: categorySummarySelect,
      },
      logs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });
};

/**
 * Mengambil data dasar tugas berdasarkan ID untuk pengecekan keberadaan dan kepemilikan (anti-IDOR).
 */
export const findTaskById = async (taskId: string): Promise<Task | null> => {
  return prisma.task.findUnique({
    where: { id: taskId },
  });
};

/**
 * Membuat tugas baru sekaligus mencatat entri awal `CREATED` di tabel `task_logs`
 * dalam satu transaksi atomik (prisma.$transaction) agar data selalu konsisten.
 */
export const createTaskWithLog = async (
  userId: string,
  data: CreateTaskRepoData
): Promise<TaskWithCategory> => {
  return prisma.$transaction(async (tx) => {
    const createdTask = await tx.task.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate,
        categoryId: data.categoryId,
      },
      include: {
        category: {
          select: categorySummarySelect,
        },
      },
    });

    await tx.taskLog.create({
      data: {
        taskId: createdTask.id,
        userId,
        action: TaskLogAction.CREATED,
        previousStatus: null,
        newStatus: createdTask.status,
      },
    });

    return createdTask;
  }, { maxWait: 10000, timeout: 15000 });
};

/**
 * Memperbarui data tugas dalam satu transaksi atomik (prisma.$transaction).
 * Jika status tugas berubah (statusChange tersedia), sistem otomatis mencatat entri `STATUS_CHANGED`.
 */
export const updateTaskWithLog = async (
  taskId: string,
  userId: string,
  data: UpdateTaskRepoData,
  statusChange?: TaskStatusChange
): Promise<TaskWithCategory> => {
  return prisma.$transaction(async (tx) => {
    const updatedTask = await tx.task.update({
      where: { id: taskId },
      data,
      include: {
        category: {
          select: categorySummarySelect,
        },
      },
    });

    if (statusChange) {
      await tx.taskLog.create({
        data: {
          taskId,
          userId,
          action: TaskLogAction.STATUS_CHANGED,
          previousStatus: statusChange.previousStatus,
          newStatus: statusChange.newStatus,
        },
      });
    }

    return updatedTask;
  }, { maxWait: 10000, timeout: 15000 });
};

/**
 * Menghapus tugas secara permanen.
 * Seluruh entri di tabel `task_logs` terkait ikut terhapus otomatis melalui ON DELETE CASCADE.
 */
export const deleteTask = async (taskId: string): Promise<Task> => {
  return prisma.task.delete({
    where: { id: taskId },
  });
};
