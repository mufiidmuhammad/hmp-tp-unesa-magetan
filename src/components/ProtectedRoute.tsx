import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { hasPermission } from '../lib/rbac';
import type { PermissionCode } from '../types/database';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: PermissionCode;
}

/**
 * Guard rute admin bersifat fail-closed:
 * - Memblokir akses saat status autentikasi belum pasti (loading)
 * - Memblokir akun yang belum aktif (`is_active = false`)
 * - Memblokir sub-rute apabila peran tidak memiliki `requiredPermission`
 */
export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const { admin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="glass-panel rounded-2xl px-6 py-4 text-sm text-[var(--text-secondary)]">
          Memverifikasi sesi dan hak akses...
        </div>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (!admin.is_active) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="glass-panel max-w-md rounded-2xl p-6 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 mx-auto text-[#9E1B45]" />
          <h2 className="font-display text-lg font-bold">Akun Belum Diaktifkan</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Akun admin baru secara bawaan berada dalam status nonaktif. Hubungi Super Admin HMP TP
            untuk mengaktifkan akses Anda.
          </p>
        </div>
      </div>
    );
  }

  if (requiredPermission && !hasPermission(admin, requiredPermission)) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center p-6">
        <div className="glass-panel max-w-md rounded-2xl p-6 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 mx-auto text-[#9E1B45]" />
          <h2 className="font-display text-lg font-bold">Akses Ditolak (403)</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Peran Anda saat ini tidak memiliki izin <code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">{requiredPermission}</code> untuk mengakses halaman ini.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
