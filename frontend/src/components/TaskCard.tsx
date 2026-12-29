import { Calendar, Eye, Pencil, Trash2 } from 'lucide-react';
import type { Task, TaskPriority, TaskStatus } from '../types';

interface TaskCardProps {
  task: Task;
  isUpdatingStatus: boolean;
  onQuickStatusChange: (taskId: string, status: TaskStatus) => void;
  onViewDetail: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

const statusConfig: Record<TaskStatus, { label: string; className: string }> = {
  TODO: {
    label: 'Belum Dikerjakan',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  IN_PROGRESS: {
    label: 'Sedang Dikerjakan',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  DONE: {
    label: 'Selesai',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

const priorityConfig: Record<TaskPriority, { label: string; className: string }> = {
  LOW: {
    label: 'Prioritas Rendah',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  MEDIUM: {
    label: 'Prioritas Sedang',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  HIGH: {
    label: 'Prioritas Tinggi',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

const formatDueDate = (isoDate: string): string => {
  return new Date(isoDate).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const TaskCard = ({
  task,
  isUpdatingStatus,
  onQuickStatusChange,
  onViewDetail,
  onEdit,
  onDelete,
}: TaskCardProps) => {
  const statusStyle = statusConfig[task.status];
  const priorityStyle = priorityConfig[task.priority];

  const isOverdue =
    task.dueDate !== null &&
    task.status !== 'DONE' &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <article className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Baris Badge: Status, Prioritas, Kategori */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusStyle.className}`}
          >
            {statusStyle.label}
          </span>

          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${priorityStyle.className}`}
          >
            {priorityStyle.label}
          </span>

          {task.category && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: task.category.color || '#64748B' }}
              />
              {task.category.name}
            </span>
          )}
        </div>

        {/* Judul & Potongan Deskripsi */}
        <div>
          <button
            type="button"
            onClick={() => onViewDetail(task.id)}
            className="text-left text-base font-semibold text-slate-900 hover:text-blue-600 transition line-clamp-2"
          >
            {task.title}
          </button>
          {task.description ? (
            <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{task.description}</p>
          ) : (
            <p className="mt-1.5 text-xs italic text-slate-400">Tidak ada deskripsi tambahan</p>
          )}
        </div>

        {/* Tenggat Waktu */}
        {task.dueDate && (
          <div
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isOverdue ? 'text-rose-600' : 'text-slate-500'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              Tenggat: {formatDueDate(task.dueDate)}
              {isOverdue ? ' (Terlambat)' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Footer Kartu: Ubah Status Cepat + Aksi */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <select
          value={task.status}
          disabled={isUpdatingStatus}
          onChange={(e) => onQuickStatusChange(task.id, e.target.value as TaskStatus)}
          aria-label={`Ubah status tugas ${task.title}`}
          className="text-xs font-medium rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
        >
          <option value="TODO">Belum Dikerjakan</option>
          <option value="IN_PROGRESS">Sedang Dikerjakan</option>
          <option value="DONE">Selesai</option>
        </select>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onViewDetail(task.id)}
            title="Lihat detail & riwayat aktivitas"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Detail</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Edit tugas"
            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition"
          >
            <Pencil className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            title="Hapus tugas"
            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
