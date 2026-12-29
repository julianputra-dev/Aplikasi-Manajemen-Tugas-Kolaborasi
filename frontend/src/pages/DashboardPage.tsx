import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  SearchX,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createTask,
  deleteTask,
  extractApiError,
  fetchCategories,
  fetchTasks,
  updateTask,
} from '../api/client';
import { CategoryModal } from '../components/CategoryModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Navbar } from '../components/Navbar';
import { TaskCard } from '../components/TaskCard';
import { TaskDetailModal } from '../components/TaskDetailModal';
import { TaskFilterBar, type TaskFilterState } from '../components/TaskFilterBar';
import { TaskFormModal } from '../components/TaskFormModal';
import { useDebounce } from '../hooks/useDebounce';
import type {
  CreateTaskPayload,
  Task,
  TaskQueryParams,
  TaskStatus,
  UpdateTaskPayload,
} from '../types';

const INITIAL_FILTERS: TaskFilterState = {
  search: '',
  status: '',
  priority: '',
  categoryId: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

const PAGE_LIMIT = 9;

/**
 * Komponen skeleton loading yang ditampilkan selama daftar tugas sedang dimuat dari server.
 */
const TaskSkeletonGrid = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {Array.from({ length: 6 }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 animate-pulse"
      >
        <div className="flex gap-2">
          <div className="h-5 w-24 bg-slate-200 rounded-full" />
          <div className="h-5 w-20 bg-slate-200 rounded-full" />
        </div>
        <div className="space-y-2">
          <div className="h-5 w-3/4 bg-slate-200 rounded" />
          <div className="h-4 w-full bg-slate-100 rounded" />
          <div className="h-4 w-2/3 bg-slate-100 rounded" />
        </div>
        <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
          <div className="h-7 w-28 bg-slate-200 rounded-lg" />
          <div className="h-7 w-20 bg-slate-100 rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

export const DashboardPage = () => {
  const queryClient = useQueryClient();

  // State filter, pencarian, dan halaman pagination
  const [filters, setFilters] = useState<TaskFilterState>(INITIAL_FILTERS);
  const [page, setPage] = useState<number>(1);

  // Gunakan debounce 400 ms agar pencarian judul tidak memicu request di setiap ketikan tombol
  const debouncedSearch = useDebounce(filters.search, 400);

  // State kontrol modal dan dialog konfirmasi
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  // Kembalikan halaman ke 1 setiap kali kriteria pencarian atau filter berubah
  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    filters.status,
    filters.priority,
    filters.categoryId,
    filters.sortBy,
    filters.sortOrder,
  ]);

  const queryParams: TaskQueryParams = {
    search: debouncedSearch,
    status: filters.status,
    priority: filters.priority,
    categoryId: filters.categoryId,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    page,
    limit: PAGE_LIMIT,
  };

  // Query daftar kategori milik pengguna aktif
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  // Query daftar tugas server-side (otomatis di-refetch saat queryParams berubah)
  const {
    data: taskResponse,
    isLoading: isLoadingTasks,
    isFetching: isFetchingTasks,
    isError: isTasksError,
    refetch: refetchTasks,
  } = useQuery({
    queryKey: ['tasks', queryParams],
    queryFn: () => fetchTasks(queryParams),
  });

  const tasks = taskResponse?.data ?? [];
  const meta = taskResponse?.meta ?? {
    page: 1,
    limit: PAGE_LIMIT,
    totalItems: 0,
    totalPages: 0,
  };

  // Helper invalidasi cache TanStack Query agar daftar tugas dan activity log langsung diperbarui
  const invalidateTasksCache = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: ['task-detail'] }),
    ]);
  };

  // Mutasi tambah tugas
  const createTaskMutation = useMutation({
    mutationFn: (payload: CreateTaskPayload) => createTask(payload),
    onSuccess: async () => {
      await invalidateTasksCache();
      toast.success('Tugas baru berhasil dibuat');
    },
  });

  // Mutasi perbarui tugas (dari modal edit maupun dropdown status cepat)
  const updateTaskMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTaskPayload }) =>
      updateTask(id, payload),
    onSuccess: async () => {
      await invalidateTasksCache();
    },
  });

  // Mutasi hapus tugas permanen
  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: async () => {
      await invalidateTasksCache();
      setDeletingTask(null);
      toast.success('Tugas berhasil dihapus');
    },
    onError: (error) => {
      toast.error(extractApiError(error).message);
    },
  });

  const handleFilterChange = <K extends keyof TaskFilterState>(
    key: K,
    value: TaskFilterState[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    filters.search.trim() ||
      filters.status ||
      filters.priority ||
      filters.categoryId ||
      filters.sortBy !== 'createdAt' ||
      filters.sortOrder !== 'desc'
  );

  const handleOpenCreateTask = () => {
    setEditingTask(null);
    setIsTaskFormOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setIsTaskFormOpen(true);
  };

  const handleSubmitTaskForm = async (payload: CreateTaskPayload | UpdateTaskPayload) => {
    if (editingTask) {
      await updateTaskMutation.mutateAsync({
        id: editingTask.id,
        payload,
      });
      toast.success('Tugas berhasil diperbarui');
    } else {
      await createTaskMutation.mutateAsync(payload as CreateTaskPayload);
    }
  };

  const handleQuickStatusChange = (taskId: string, status: TaskStatus) => {
    updateTaskMutation.mutate(
      { id: taskId, payload: { status } },
      {
        onSuccess: () => {
          toast.success('Status tugas berhasil diperbarui');
        },
        onError: (error) => {
          toast.error(extractApiError(error).message);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar onOpenCategories={() => setIsCategoryModalOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header Dashboard & Tombol Tambah Tugas */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Daftar Tugas Saya</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Total {meta.totalItems} tugas
              {isFetchingTasks && !isLoadingTasks ? ' • Memperbarui data...' : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateTask}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Tugas</span>
          </button>
        </div>

        {/* Filter, Search Debounced, & Sorting */}
        <TaskFilterBar
          filters={filters}
          categories={categories}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Daftar Tugas / Loading / Error / Empty State */}
        {isLoadingTasks ? (
          <TaskSkeletonGrid />
        ) : isTasksError ? (
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Gagal Memuat Daftar Tugas</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Terjadi kendala saat mengambil data dari server. Pastikan server backend aktif lalu
              coba muat ulang.
            </p>
            <button
              type="button"
              onClick={() => void refetchTasks()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
            >
              Coba Lagi
            </button>
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            {hasActiveFilters ? (
              <>
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
                  <SearchX className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  Tidak Ada Tugas yang Cocok
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Tidak ditemukan tugas yang sesuai dengan kata kunci atau filter yang Anda pilih.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition"
                >
                  Reset Filter
                </button>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">Belum Ada Tugas</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Mulai tambahkan tugas pertama Anda untuk melacak progres dan riwayat aktivitas
                  secara otomatis.
                </p>
                <button
                  type="button"
                  onClick={handleOpenCreateTask}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
                >
                  <Plus className="w-4 h-4" />
                  Buat Tugas Pertama
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isUpdatingStatus={updateTaskMutation.isPending}
                  onQuickStatusChange={handleQuickStatusChange}
                  onViewDetail={(id) => setDetailTaskId(id)}
                  onEdit={handleOpenEditTask}
                  onDelete={(selectedTask) => setDeletingTask(selectedTask)}
                />
              ))}
            </div>

            {/* Kontrol Server-Side Pagination */}
            {meta.totalPages > 1 && (
              <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  Halaman <span className="font-semibold text-slate-900">{meta.page}</span> dari{' '}
                  <span className="font-semibold text-slate-900">{meta.totalPages}</span> (
                  {meta.totalItems} total tugas)
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((prev) => Math.min(meta.totalPages, prev + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Berikutnya
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modal Tambah / Edit Tugas */}
      <TaskFormModal
        isOpen={isTaskFormOpen}
        editingTask={editingTask}
        categories={categories}
        onClose={() => {
          setIsTaskFormOpen(false);
          setEditingTask(null);
        }}
        onSubmitTask={handleSubmitTaskForm}
      />

      {/* Modal Detail Tugas & Timeline Activity Log */}
      <TaskDetailModal taskId={detailTaskId} onClose={() => setDetailTaskId(null)} />

      {/* Modal Manajemen Kategori */}
      <CategoryModal
        isOpen={isCategoryModalOpen}
        categories={categories}
        onClose={() => setIsCategoryModalOpen(false)}
      />

      {/* Dialog Konfirmasi Hapus Tugas */}
      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        title="Hapus Tugas Permanen?"
        description={`Tugas "${deletingTask?.title ?? ''}" beserta seluruh riwayat aktivitasnya akan dihapus permanen dan tidak dapat dikembalikan.`}
        confirmLabel="Ya, Hapus Tugas"
        isLoading={deleteTaskMutation.isPending}
        onCancel={() => setDeletingTask(null)}
        onConfirm={() => {
          if (deletingTask) {
            deleteTaskMutation.mutate(deletingTask.id);
          }
        }}
      />
    </div>
  );
};
