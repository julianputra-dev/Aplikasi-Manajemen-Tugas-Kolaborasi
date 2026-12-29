import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, FolderKanban, Loader2, LogOut, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';

interface NavbarProps {
  onOpenCategories: () => void;
}

export const Navbar = ({ onOpenCategories }: NavbarProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success('Anda telah keluar dari akun.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Gagal keluar dari sesi. Silakan coba lagi.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Identitas Aplikasi */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              Task &amp; Activity Tracker
            </h1>
            <p className="hidden sm:block text-xs text-slate-500">
              Manajemen Tugas &amp; Riwayat Progres
            </p>
          </div>
        </div>

        {/* Info Pengguna & Aksi */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-sm text-slate-700">
              <UserIcon className="w-4 h-4 text-slate-500" />
              <span className="font-medium max-w-[160px] truncate">{user.name}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenCategories}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition"
          >
            <FolderKanban className="w-4 h-4 text-blue-600" />
            <span>Kategori</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs sm:text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 transition"
          >
            {isLoggingOut ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
};
