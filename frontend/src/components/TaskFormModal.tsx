import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { extractApiError } from '../api/client';
import type { Category, CreateTaskPayload, Task, UpdateTaskPayload } from '../types';

const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Judul tugas wajib diisi')
    .max(200, 'Judul tugas maksimal 200 karakter'),
  description: z
    .string()
    .trim()
    .max(2000, 'Deskripsi tugas maksimal 2000 karakter')
    .optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  dueDate: z.string().optional(),
  categoryId: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskFormSchema>;

interface TaskFormModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  categories: Category[];
  onClose: () => void;
  onSubmitTask: (payload: CreateTaskPayload | UpdateTaskPayload) => Promise<void>;
}

const toDateInputValue = (isoDate: string | null): string => {
  if (!isoDate) return '';
  return isoDate.slice(0, 10);
};

export const TaskFormModal = ({
  isOpen,
  editingTask,
  categories,
  onClose,
  onSubmitTask,
}: TaskFormModalProps) => {
  const isEditing = Boolean(editingTask);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'TODO',
      priority: 'MEDIUM',
      dueDate: '',
      categoryId: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    if (editingTask) {
      reset({
        title: editingTask.title,
        description: editingTask.description ?? '',
        status: editingTask.status,
        priority: editingTask.priority,
        dueDate: toDateInputValue(editingTask.dueDate),
        categoryId: editingTask.categoryId ?? '',
      });
    } else {
      reset({
        title: '',
        description: '',
        status: 'TODO',
        priority: 'MEDIUM',
        dueDate: '',
        categoryId: '',
      });
    }
  }, [isOpen, editingTask, reset]);

  if (!isOpen) return null;

  const onSubmit = async (values: TaskFormValues) => {
    try {
      const payload: CreateTaskPayload = {
        title: values.title,
        description: values.description && values.description.length > 0 ? values.description : null,
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate ? new Date(`${values.dueDate}T23:59:59.000Z`).toISOString() : null,
        categoryId: values.categoryId ? values.categoryId : null,
      };

      await onSubmitTask(payload);
      onClose();
    } catch (error) {
      const apiError = extractApiError(error);

      // Tampilkan pesan error validasi per-field dari backend langsung di input terkait
      if (apiError.errors) {
        const validFields: Array<keyof TaskFormValues> = [
          'title',
          'description',
          'status',
          'priority',
          'dueDate',
          'categoryId',
        ];
        Object.entries(apiError.errors).forEach(([field, message]) => {
          if (validFields.includes(field as keyof TaskFormValues)) {
            setError(field as keyof TaskFormValues, { type: 'server', message });
          }
        });
      }

      toast.error(apiError.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-form-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="task-form-modal-title" className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Edit Tugas' : 'Tambah Tugas Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4" noValidate>
          {/* Judul */}
          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-slate-700 mb-1">
              Judul Tugas <span className="text-rose-500">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              placeholder="Contoh: Menyelesaikan laporan proyek mingguan"
              {...register('title')}
              className={`w-full px-3.5 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2 ${
                errors.title
                  ? 'border-red-400 focus:ring-red-200'
                  : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          {/* Deskripsi */}
          <div>
            <label
              htmlFor="task-description"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Deskripsi (Opsional)
            </label>
            <textarea
              id="task-description"
              rows={3}
              placeholder="Tuliskan detail atau catatan penting mengenai tugas ini..."
              {...register('description')}
              className={`w-full px-3.5 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2 ${
                errors.description
                  ? 'border-red-400 focus:ring-red-200'
                  : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>

          {/* Status & Prioritas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-status"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Status
              </label>
              <select
                id="task-status"
                {...register('status')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="TODO">Belum Dikerjakan</option>
                <option value="IN_PROGRESS">Sedang Dikerjakan</option>
                <option value="DONE">Selesai</option>
              </select>
              {errors.status && (
                <p className="mt-1 text-xs text-red-600">{errors.status.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Prioritas
              </label>
              <select
                id="task-priority"
                {...register('priority')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="LOW">Rendah</option>
                <option value="MEDIUM">Sedang</option>
                <option value="HIGH">Tinggi</option>
              </select>
              {errors.priority && (
                <p className="mt-1 text-xs text-red-600">{errors.priority.message}</p>
              )}
            </div>
          </div>

          {/* Tenggat Waktu & Kategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-due-date"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Tenggat Waktu (Opsional)
              </label>
              <input
                id="task-due-date"
                type="date"
                {...register('dueDate')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              {errors.dueDate && (
                <p className="mt-1 text-xs text-red-600">{errors.dueDate.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="task-category"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Kategori (Opsional)
              </label>
              <select
                id="task-category"
                {...register('categoryId')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Tanpa Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="mt-1 text-xs text-red-600">{errors.categoryId.message}</p>
              )}
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? 'Simpan Perubahan' : 'Buat Tugas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
