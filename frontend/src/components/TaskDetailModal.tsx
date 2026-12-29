import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, History, Loader2, Tag, X } from 'lucide-react';
import { fetchTaskDetail } from '../api/client';
import type { TaskPriority, TaskStatus } from '../types';

interface TaskDetailModalProps {
  taskId: string | null;
  onClose: () => void;
}

const statusLabel: Record<TaskStatus, string> = {
  TODO: 'Belum Dikerjakan',
  IN_PROGRESS: 'Sedang Dikerjakan',
  DONE: 'Selesai',
};

const priorityLabel: Record<TaskPriority, string> = {
  LOW: 'Rendah',
  MEDIUM: 'Sedang',
  HIGH: 'Tinggi',
};

const formatDateTime = (iso: string): string => {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const TaskDetailModal = ({ taskId, onClose }: TaskDetailModalProps) => {
  const {
    data: task,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: () => fetchTaskDetail(taskId!),
    enabled: Boolean(taskId),
  });

  if (!taskId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="task-detail-modal-title" className="text-lg font-semibold text-slate-900">
            Detail Tugas &amp; Activity Log
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Konten */}
        <div className="p-6 overflow-y-auto space-y-6">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <p className="text-sm">Memuat detail tugas...</p>
            </div>
          ) : isError || !task ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Gagal memuat detail tugas. Silakan tutup dan coba lagi.
            </div>
          ) : (
            <>
              {/* Informasi Utama */}
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-slate-900">{task.title}</h3>
                <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                  {task.description || 'Tidak ada deskripsi untuk tugas ini.'}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <p className="text-[11px] font-medium text-slate-500">Status</p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5">
                      {statusLabel[task.status]}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <p className="text-[11px] font-medium text-slate-500">Prioritas</p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5">
                      {priorityLabel[task.priority]}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <Tag className="w-3 h-3" /> Kategori
                    </p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">
                      {task.category ? task.category.name : 'Tanpa Kategori'}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Tenggat
                    </p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5">
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '-'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeline Activity Log */}
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2 mb-4">
                  <History className="w-4 h-4 text-blue-600" />
                  <h4 className="text-sm font-semibold text-slate-900">
                    Riwayat Aktivitas ({task.logs.length})
                  </h4>
                </div>

                {task.logs.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada catatan aktivitas.</p>
                ) : (
                  <ol className="relative border-l border-slate-200 ml-2 space-y-4">
                    {task.logs.map((log) => (
                      <li key={log.id} className="ml-5">
                        <span
                          className={`absolute -left-[7px] mt-1.5 w-3 h-3 rounded-full ring-4 ring-white ${
                            log.action === 'CREATED' ? 'bg-blue-600' : 'bg-amber-500'
                          }`}
                        />
                        <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
                          {log.action === 'CREATED' ? (
                            <p className="text-sm text-slate-800">
                              Tugas dibuat dengan status awal{' '}
                              <span className="font-semibold text-blue-700">
                                {statusLabel[log.newStatus]}
                              </span>
                            </p>
                          ) : (
                            <p className="text-sm text-slate-800">
                              Status diubah dari{' '}
                              <span className="font-semibold text-slate-700">
                                {log.previousStatus ? statusLabel[log.previousStatus] : '-'}
                              </span>{' '}
                              menjadi{' '}
                              <span className="font-semibold text-amber-700">
                                {statusLabel[log.newStatus]}
                              </span>
                            </p>
                          )}
                          <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="w-3 h-3" />
                            {formatDateTime(log.createdAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 flex justify-end bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
