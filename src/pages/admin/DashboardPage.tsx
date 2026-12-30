import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Calendar,
  FolderKanban,
  Image as ImageIcon,
  Newspaper,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { fetchDashboardCounts } from '../../lib/dataService';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLE_PERMISSIONS } from '../../lib/rbac';
import type { DashboardCounts } from '../../types/database';

export function DashboardPage() {
  const { admin } = useAuth();
  const [counts, setCounts] = useState<DashboardCounts | null>(null);

  useEffect(() => {
    fetchDashboardCounts(admin).then(setCounts);
  }, [admin]);

  const cards = [
    { label: 'Fungsionaris Aktif', value: counts?.officers ?? 0, icon: Users, to: '/admin/fungsionaris' },
    { label: 'Berita Terbit', value: counts?.articlesPublished ?? 0, icon: Newspaper, to: '/admin/berita' },
    { label: 'Draft Berita', value: counts?.articlesDraft ?? 0, icon: Newspaper, to: '/admin/berita' },
    { label: 'Program Kerja', value: counts?.programs ?? 0, icon: FolderKanban, to: '/admin/program' },
    { label: 'Agenda Mendatang', value: counts?.agendasUpcoming ?? 0, icon: Calendar, to: '/admin/agenda' },
    { label: 'Album Galeri', value: counts?.albums ?? 0, icon: ImageIcon, to: '/admin/galeri' },
    { label: 'Arsip Terakses', value: counts?.archives ?? 0, icon: Archive, to: '/admin/arsip' },
    { label: 'Admin Aktif', value: counts?.adminsActive ?? 0, icon: ShieldCheck, to: '/admin/kelola-admin' },
  ];

  const myPerms = admin ? Array.from(ROLE_PERMISSIONS[admin.role_code]) : [];

  return (
    <div className="space-y-8">
      <header className="glass-panel rounded-2xl p-6 space-y-1.5">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#9E1B45] dark:text-[#64C9D8]">
          Ringkasan Sistem
        </div>
        <h1 className="font-display text-2xl font-bold">
          Selamat datang, {admin?.full_name}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Peran aktif: <strong>{admin ? ROLE_LABELS[admin.role_code] : ''}</strong> —{' '}
          {admin ? ROLE_DESCRIPTIONS[admin.role_code] : ''}
        </p>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Link key={card.label} to={card.to} className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">{card.label}</span>
              <card.icon className="w-4 h-4 text-[#9E1B45] dark:text-[#64C9D8]" />
            </div>
            <div className="font-display text-2xl font-bold">{card.value}</div>
          </Link>
        ))}
      </section>

      <section className="glass-panel rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-base font-bold">Izin Aktif Peran Anda (Matriks RBAC)</h2>
        <div className="flex flex-wrap gap-2">
          {myPerms.map((perm) => (
            <span
              key={perm}
              className="px-2.5 py-1 rounded-lg text-xs font-mono bg-[#9E1B45]/10 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8]"
            >
              {perm}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
