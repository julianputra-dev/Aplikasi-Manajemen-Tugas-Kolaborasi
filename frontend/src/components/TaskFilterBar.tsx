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
  onSortChange: (sortBy: TaskSortBy, sortOrder: SortOrder) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

// Nilai gabungan untuk satu dropdown pengurutan eksplisit
type CombinedSortOption = 'createdAt:desc' | 'createdAt:asc' | 'dueDate:asc' | 'priority:desc';

export const TaskFilterBar = ({
  filters,
  categories,
  onFilterChange,
  onSortChange,
  onReset,
  hasActiveFilters,
}: TaskFilterBarProps) => {
  const currentSortValue: CombinedSortOption = (() => {
    const raw = `${filters.sortBy}:${filters.sortOrder}`;
    if (
      raw === 'createdAt:desc' ||
      raw === 'createdAt:asc' ||
      raw === 'dueDate:asc' ||
      raw === 'priority:desc'
    ) {
      return raw;
    }
    return 'createdAt:desc';
  })();

  const handleSortSelect = (value: string) => {
    const [sortBy, sortOrder] = value.split(':') as [TaskSortBy, SortOrder];
    onSortChange(sortBy, sortOrder);
  };

  return (
    <div className="space-y-2.5">
      {/* Baris kontrol berdiri langsung di atas kanvas zinc-50 tanpa kotak pembungkus luar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Input Pencarian Judul (terhubung dengan useDebounce 400ms di DashboardPage) */}
        <div className="relative w-full md:flex-[2_1_240px] min-w-[220px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
            placeholder="Cari judul tugas..."
            aria-label="Cari judul tugas"
            className="w-full h-10 pl-10 pr-3.5 text-sm rounded-lg border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-colors"
          />
        </div>

        {/* Filter Status */}
        <div className="flex-1 min-w-[155px]">
          <select
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value as TaskStatus | '')}
            aria-label="Filter berdasarkan status"
            className="w-full h-10 px-3 text-sm rounded-lg border border-zinc-300 bg-white text-zinc-700 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-colors"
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
            className="w-full h-10 px-3 text-sm rounded-lg border border-zinc-300 bg-white text-zinc-700 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-colors"
          >
            <option value="">Semua Prioritas</option>
            <option value="HIGH">Prioritas Tinggi</option>
            <option value="MEDIUM">Prioritas Sedang</option>
            <option value="LOW">Prioritas Rendah</option>
          </select>
        </div>

        {/* Filter Kategori */}
        <div className="flex-1 min-w-[155px]">
          <select
            value={filters.categoryId}
            onChange={(e) => onFilterChange('categoryId', e.target.value)}
            aria-label="Filter berdasarkan kategori"
            className="w-full h-10 px-3 text-sm rounded-lg border border-zinc-300 bg-white text-zinc-700 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-colors"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Satu Dropdown Pengurutan Eksplisit */}
        <div className="flex-1 min-w-[205px]">
          <select
            value={currentSortValue}
            onChange={(e) => handleSortSelect(e.target.value)}
            aria-label="Urutkan tugas"
            className="w-full h-10 px-3 text-sm rounded-lg border border-zinc-300 bg-white text-zinc-700 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-colors"
          >
            <option value="createdAt:desc">Urutkan: Terbaru</option>
            <option value="createdAt:asc">Urutkan: Terlama</option>
            <option value="dueDate:asc">Urutkan: Tenggat Terdekat</option>
            <option value="priority:desc">Urutkan: Prioritas Tertinggi</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset semua filter
          </button>
        </div>
      )}
    </div>
  );
};
