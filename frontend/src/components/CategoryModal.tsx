import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  createCategory,
  deleteCategory,
  extractApiError,
  updateCategory,
} from '../api/client';
import type { Category } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface CategoryModalProps {
  isOpen: boolean;
  categories: Category[];
  onClose: () => void;
}

const PRESET_COLORS = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#64748B',
];

export const CategoryModal = ({ isOpen, categories, onClose }: CategoryModalProps) => {
  const queryClient = useQueryClient();

  // State form tambah kategori baru
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[0]);
  const [formError, setFormError] = useState<string | null>(null);

  // State edit kategori secara inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PRESET_COLORS[0]);

  // State dialog konfirmasi hapus kategori
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  // Invalidasi cache kategori dan tugas agar perubahan label/warna langsung tampil di dashboard
  const invalidateCategoryAndTasks = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['categories'] }),
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: createCategory,
    onSuccess: async () => {
      await invalidateCategoryAndTasks();
      setNewName('');
      setNewColor(PRESET_COLORS[0]);
      setFormError(null);
      toast.success('Kategori berhasil ditambahkan');
    },
    onError: (error) => {
      const apiError = extractApiError(error);
      setFormError(apiError.errors?.name || apiError.message);
      toast.error(apiError.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, color }: { id: string; name: string; color: string }) =>
      updateCategory(id, { name, color }),
    onSuccess: async () => {
      await invalidateCategoryAndTasks();
      setEditingId(null);
      toast.success('Kategori berhasil diperbarui');
    },
    onError: (error) => {
      const apiError = extractApiError(error);
      toast.error(apiError.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: async () => {
      await invalidateCategoryAndTasks();
      setDeletingCategory(null);
      toast.success('Kategori berhasil dihapus');
    },
    onError: (error) => {
      const apiError = extractApiError(error);
      toast.error(apiError.message);
    },
  });

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError('Nama kategori wajib diisi');
      return;
    }
    setFormError(null);
    createMutation.mutate({ name: trimmed, color: newColor });
  };

  const startEditing = (cat: Category) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color || PRESET_COLORS[0]);
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error('Nama kategori tidak boleh kosong');
      return;
    }
    updateMutation.mutate({ id, name: trimmed, color: editColor });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
      >
        <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div>
              <h2 id="category-modal-title" className="text-lg font-semibold text-slate-900">
                Kelola Kategori
              </h2>
              <p className="text-xs text-slate-500">
                Kelompokkan tugas Anda dengan label warna kustom.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-6">
            {/* Form Tambah Kategori */}
            <form onSubmit={handleCreate} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label htmlFor="new-category-name" className="block text-sm font-medium text-slate-800">
                Tambah Kategori Baru
              </label>

              <div className="flex gap-2">
                <input
                  id="new-category-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Kuliah, Proyek, Pribadi"
                  maxLength={50}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Tambah
                </button>
              </div>

              {/* Pilihan Warna Preset */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-slate-500">Warna:</span>
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewColor(color)}
                    aria-label={`Pilih warna ${color}`}
                    className={`w-6 h-6 rounded-full transition ${
                      newColor === color ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              {formError && <p className="text-xs text-red-600">{formError}</p>}
            </form>

            {/* Daftar Kategori */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Daftar Kategori ({categories.length})
              </h3>

              {categories.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-300 rounded-xl">
                  Belum ada kategori. Tambahkan kategori pertama Anda di atas.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {categories.map((cat) => (
                    <li key={cat.id} className="p-3 bg-white flex items-center justify-between gap-2">
                      {editingId === cat.id ? (
                        <div className="flex-1 flex flex-wrap items-center gap-2">
                          <input
                            type="color"
                            value={editColor}
                            onChange={(e) => setEditColor(e.target.value)}
                            aria-label="Pilih warna kategori"
                            className="w-8 h-8 rounded cursor-pointer border border-slate-300 p-0.5"
                          />
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            maxLength={50}
                            className="flex-1 min-w-[140px] px-2.5 py-1.5 text-sm rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={updateMutation.isPending}
                            onClick={() => handleSaveEdit(cat.id)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                            title="Simpan"
                          >
                            {updateMutation.isPending ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                            title="Batal"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color || '#64748B' }}
                            />
                            <span className="text-sm font-medium text-slate-800 truncate">
                              {cat.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditing(cat)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition"
                              title="Edit kategori"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCategory(cat)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition"
                              title="Hapus kategori"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="px-6 py-3.5 border-t border-slate-200 flex justify-end bg-slate-50">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition"
            >
              Selesai
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deletingCategory)}
        title="Hapus Kategori?"
        description={`Kategori "${deletingCategory?.name ?? ''}" akan dihapus permanen. Tugas yang menggunakan kategori ini tetap tersimpan tanpa label kategori.`}
        confirmLabel="Ya, Hapus Kategori"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingCategory(null)}
        onConfirm={() => {
          if (deletingCategory) {
            deleteMutation.mutate(deletingCategory.id);
          }
        }}
      />
    </>
  );
};
