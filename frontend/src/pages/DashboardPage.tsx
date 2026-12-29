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
  SortOrder,
  Task,
  TaskQueryParams,
  TaskSortBy,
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
 * Komponen skeleton loading netral selama daftar tugas sedang dimuat dari server.
 */
const TaskSkeletonGrid = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
    {Array.from({ length: 6 }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white rounded-xl border border-zinc-200 p-5 space-y-4 animate-pulse"
      >
        <div className="space-y-2">
          <div className="h-5 w-3/4 bg-zinc-200 rounded" />
          <div className="h-4 w-full bg-zinc-100 rounded" />
          <div className="h-4 w-2/3 bg-zinc-100 rounded" />
        </div>
        <div className="flex gap-2">
          <div className="h-5 w-16 bg-zinc-100 rounded-md" />
          <div className="h-5 w-20 bg-zinc-100 rounded-md" />
        </div>
        <div className="pt-3.5 border-t border-zinc-100 flex justify-between items-center">
          <div className="h-8 w-32 bg-zinc-100 rounded-lg" />
          <div className="h-8 w-20 bg-zinc-100 rounded-lg" />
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

  const handleSortChange = (sortBy: TaskSortBy, sortOrder: SortOrder) => {
    setFilters((prev) => ({ ...prev, sortBy, sortOrder }));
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
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      <Navbar onOpenCategories={() => setIsCategoryModalOpen(true)} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header Dashboard & Tombol Tambah Tugas */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
              Daftar Tugas Saya
            </h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              Total {meta.totalItems} tugas
              {isFetchingTasks && !isLoadingTasks ? ' • Memperbarui data...' : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateTask}
            className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Tugas</span>
          </button>
        </div>

        {/* Filter, Search Debounced, & Dropdown Pengurutan Eksplisit */}
        <TaskFilterBar
          filters={filters}
          categories={categories}
          onFilterChange={handleFilterChange}
          onSortChange={handleSortChange}
          onReset={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Daftar Tugas / Loading / Error / Empty State */}
        {isLoadingTasks ? (
          <TaskSkeletonGrid />
        ) : isTasksError ? (
          <div className="bg-white rounded-xl border border-zinc-200 p-8 text-center space-y-3">
            <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 text-red-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900">Gagal Memuat Daftar Tugas</h3>
            <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
              Terjadi kendala saat mengambil data dari server. Pastikan server backend aktif lalu
              coba muat ulang.
            </p>
            <button
              type="button"
              onClick={() => void refetchTasks()}
              className="h-9 px-4 inline-flex items-center gap-2 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-zinc-300 p-10 text-center space-y-3">
            {hasActiveFilters ? (
              <>
                <div className="w-11 h-11 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-600 mx-auto flex items-center justify-center">
                  <SearchX className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-zinc-900">
                  Tidak Ada Tugas yang Cocok
                </h3>
                <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
                  Tidak ditemukan tugas yang sesuai dengan kata kunci atau filter yang Anda pilih.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-9 px-4 inline-flex items-center gap-2 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  Reset Filter
                </button>
              </>
            ) : (
              <>
                <div className="w-11 h-11 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 mx-auto flex items-center justify-center">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-zinc-900">Belum Ada Tugas</h3>
                <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
                  Mulai tambahkan tugas pertama Anda untuk melacak progres dan riwayat aktivitas
                  secara otomatis.
                </p>
                <button
                  type="button"
                  onClick={handleOpenCreateTask}
                  className="h-10 px-4 inline-flex items-center gap-2 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Buat Tugas Pertama
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
              <div className="bg-white rounded-xl border border-zinc-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-zinc-600">
                  Halaman <span className="font-semibold text-zinc-900">{meta.page}</span> dari{' '}
                  <span className="font-semibold text-zinc-900">{meta.totalPages}</span> (
                  {meta.totalItems} total tugas)
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="h-9 inline-flex items-center gap-1 px-3 text-sm font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 hover:border-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((prev) => Math.min(meta.totalPages, prev + 1))}
                    className="h-9 inline-flex items-center gap-1 px-3 text-sm font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 hover:border-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
