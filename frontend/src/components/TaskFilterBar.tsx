import { RotateCcw, Search } from 'lucide-react';
import type { Category, SortOrder, TaskPriority, TaskSortBy, TaskStatus } from '../types';

export interface TaskFilterState {
  search: string;
  status: TaskStatus | '';
  priority: TaskPriority | '';
  categoryId: string;
  sortBy: TaskSortBy;
  sortOrder: SortOrder;
}

interface TaskFilterBarProps {
  filters: TaskFilterState;
  categories: Category[];
  onFilterChange: <K extends keyof TaskFilterState>(key: K, value: TaskFilterState[K]) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export const TaskFilterBar = ({
  filters,
  categories,
  onFilterChange,
  onReset,
  hasActiveFilters,
}: TaskFilterBarProps) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
      {/* Flex-wrap dengan min-width agar seluruh input dan dropdown tetap terbaca penuh di mobile, tablet, maupun desktop */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Input Pencarian Judul (terhubung dengan useDebounce 400ms di DashboardPage) */}
        <div className="relative w-full md:flex-[2_1_240px] min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
            placeholder="Cari judul tugas..."
            aria-label="Cari judul tugas"
            className="w-full pl-10 pr-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
          />
        </div>

        {/* Filter Status */}
        <div className="flex-1 min-w-[155px]">
          <select
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value as TaskStatus | '')}
            aria-label="Filter berdasarkan status"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Semua Status</option>
            <option value="TODO">Belum Dikerjakan</option>
            <option value="IN_PROGRESS">Sedang Dikerjakan</option>
            <option value="DONE">Selesai</option>
          </select>
        </div>

        {/* Filter Prioritas */}
        <div className="flex-1 min-w-[155px]">
          <select
            value={filters.priority}
            onChange={(e) => onFilterChange('priority', e.target.value as TaskPriority | '')}
            aria-label="Filter berdasarkan prioritas"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Semua Prioritas</option>
            <option value="HIGH">Tinggi</option>
            <option value="MEDIUM">Sedang</option>
            <option value="LOW">Rendah</option>
          </select>
        </div>

        {/* Filter Kategori */}
        <div className="flex-1 min-w-[155px]">
          <select
            value={filters.categoryId}
            onChange={(e) => onFilterChange('categoryId', e.target.value)}
            aria-label="Filter berdasarkan kategori"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Urutkan Berdasarkan (sortBy) */}
        <div className="flex-1 min-w-[135px]">
          <select
            value={filters.sortBy}
            onChange={(e) => onFilterChange('sortBy', e.target.value as TaskSortBy)}
            aria-label="Urutkan berdasarkan"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="createdAt">Dibuat</option>
            <option value="dueDate">Tenggat</option>
            <option value="priority">Prioritas</option>
          </select>
        </div>

        {/* Arah Urutan (sortOrder) */}
        <div className="flex-1 min-w-[130px]">
          <select
            value={filters.sortOrder}
            onChange={(e) => onFilterChange('sortOrder', e.target.value as SortOrder)}
            aria-label="Arah urutan"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="desc">Terbaru</option>
            <option value="asc">Terlama</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset semua filter
          </button>
        </div>
      )}
    </div>
  );
};
