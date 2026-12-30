import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Archive,
  Calendar,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { hasPermission, ROLE_LABELS } from '../../lib/rbac';
import type { PermissionCode } from '../../types/database';

interface AdminNavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  permission?: PermissionCode;
}

const ADMIN_NAV: AdminNavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/fungsionaris', label: 'Fungsionaris', icon: Users, permission: 'officers.manage' },
  { to: '/admin/berita', label: 'Berita & Artikel', icon: Newspaper, permission: 'articles.manage' },
  { to: '/admin/program', label: 'Program Kerja', icon: FolderKanban, permission: 'programs.manage' },
  { to: '/admin/agenda', label: 'Agenda Kegiatan', icon: Calendar, permission: 'agendas.manage' },
  { to: '/admin/galeri', label: 'Galeri', icon: ImageIcon, permission: 'galleries.manage' },
  { to: '/admin/arsip', label: 'Arsip Privat', icon: Archive, permission: 'archives.read_internal' },
  { to: '/admin/pengaturan', label: 'Profil & Aspirasi', icon: Settings },
  { to: '/admin/kelola-admin', label: 'Manajemen Admin', icon: ShieldCheck, permission: 'admins.manage' },
];

export function AdminLayout() {
  const { admin, isDemoMode, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleNav = ADMIN_NAV.filter((item) => {
    if (!item.permission) return true;
    return hasPermission(admin, item.permission);
  });

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-68 shrink-0 flex-col glass-nav border-r border-[var(--border-glass)] p-4 justify-between">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <div className="font-display font-bold text-base">HMP Management Center</div>
            <div className="text-xs text-[var(--text-secondary)]">
              {admin ? ROLE_LABELS[admin.role_code] : ''}
              {isDemoMode ? ' • Mode Demo' : ''}
            </div>
          </div>

          <nav className="space-y-1">
            {visibleNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#9E1B45] text-[#F1E9E8] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
                  }`
                }
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[var(--border-glass)] pt-4">
          <div className="px-2 text-xs">
            <div className="font-semibold truncate">{admin?.full_name}</div>
            <div className="text-[var(--text-secondary)] truncate">{admin?.email}</div>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="btn-glass flex-1 py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Publik
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Ubah tema"
              className="btn-glass p-2 rounded-xl"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#64C9D8]" /> : <Moon className="w-4 h-4 text-[#9E1B45]" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full btn-glass py-2 px-3 rounded-xl text-xs font-semibold text-[#9E1B45] dark:text-[#64C9D8] inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 glass-nav px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu admin"
            className="btn-glass p-2 rounded-xl"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-display font-bold text-sm">HMP Management Center</span>
          <button type="button" onClick={toggleTheme} aria-label="Ubah tema" className="btn-glass p-2 rounded-xl">
            {isDark ? <Sun className="w-4 h-4 text-[#64C9D8]" /> : <Moon className="w-4 h-4 text-[#9E1B45]" />}
          </button>
        </header>

        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="w-72 glass-panel p-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm">Menu Admin</span>
                  <button type="button" onClick={() => setSidebarOpen(false)} className="btn-glass p-1.5 rounded-lg">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {visibleNav.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                          isActive ? 'bg-[#9E1B45] text-[#F1E9E8]' : 'text-[var(--text-secondary)]'
                        }`
                      }
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </NavLink>
                  ))}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-glass py-2 px-3 rounded-xl text-xs font-semibold text-[#9E1B45]"
              >
                Keluar
              </button>
            </div>
            <div className="flex-1 bg-black/45" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
