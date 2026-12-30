import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Calendar, Layers, MessageSquareHeart, Newspaper, Sparkles, Users } from 'lucide-react';
import {
  fetchAgendas,
  fetchArticles,
  fetchOfficers,
  fetchOrganizationProfile,
  fetchWorkPrograms,
} from '../../lib/dataService';
import type { Agenda, Article, OrganizationProfile, WorkProgram } from '../../types/database';

export function HomePage() {
  const [profile, setProfile] = useState<OrganizationProfile | null>(null);
  const [programs, setPrograms] = useState<WorkProgram[]>([]);
  const [agendas, setAgendas] = useState<Agenda[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [officerCount, setOfficerCount] = useState(0);

  useEffect(() => {
    Promise.all([
      fetchOrganizationProfile(),
      fetchWorkPrograms(),
      fetchAgendas(),
      fetchArticles(false),
      fetchOfficers(false),
    ]).then(([prof, progs, ags, arts, offs]) => {
      setProfile(prof);
      setPrograms(progs.filter((p) => p.is_featured).slice(0, 3));
      setAgendas(ags.filter((a) => a.status === 'upcoming').slice(0, 3));
      setArticles(arts.slice(0, 3));
      setOfficerCount(offs.length);
    });
  }, []);

  return (
    <div className="w-full px-[2cm] py-10 space-y-16">
      {/* Hero Hybrid Liquid Glass */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="glass-panel rounded-3xl p-8 sm:p-12 lg:p-16 relative overflow-hidden"
      >
        <div className="max-w-3xl space-y-6 relative z-10">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#9E1B45]/12 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8] border border-[#9E1B45]/20 dark:border-[#64C9D8]/30">
            <Sparkles className="w-3.5 h-3.5" />
            {profile?.campus_name ?? 'Universitas Negeri Surabaya Kampus 5 Magetan'}
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12]">
            {profile?.name ?? 'HMP Teknologi Pendidikan'}
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
            {profile?.tagline ??
              'Inovatif, Kolaboratif, dan Adaptif dalam Ekosistem Pembelajaran Digital.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/program"
              className="btn-primary inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
            >
              Jelajahi Program Kerja
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/aspirasi"
              className="btn-glass inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
            >
              <MessageSquareHeart className="w-4 h-4 text-[#9E1B45] dark:text-[#64C9D8]" />
              Salurkan Aspirasi
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Statistik Organisasi */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Fungsionaris Aktif', value: officerCount, icon: Users },
          { label: 'Program Unggulan', value: programs.length, icon: Layers },
          { label: 'Agenda Mendatang', value: agendas.length, icon: Calendar },
          { label: 'Publikasi Berita', value: articles.length, icon: Newspaper },
        ].map((stat) => (
          <div key={stat.label} className="glass-card rounded-2xl p-5 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-[#9E1B45]/12 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8]">
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-2xl font-bold">{stat.value}</div>
              <div className="text-xs text-[var(--text-secondary)]">{stat.label}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Program Kerja Unggulan */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold">Program Kerja Unggulan</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Inisiatif strategis HMP Teknologi Pendidikan periode berjalan.
            </p>
          </div>
          <Link to="/program" className="text-sm font-semibold text-[#9E1B45] dark:text-[#64C9D8] hover:underline">
            Lihat semua →
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {programs.map((prog) => (
            <div key={prog.id} className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#64C9D8]/18 text-[#25202B] dark:text-[#64C9D8]">
                  {prog.status}
                </span>
                <h3 className="font-display text-lg font-bold">{prog.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-3">{prog.summary}</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>Progres</span>
                  <span className="font-semibold text-[var(--text-primary)]">{prog.progress_percent}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#9E1B45] to-[#64C9D8]"
                    style={{ width: `${prog.progress_percent}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Agenda Terdekat & Berita Terbaru */}
      <section className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Agenda Terdekat</h2>
            <Link to="/agenda" className="text-sm font-semibold text-[#9E1B45] dark:text-[#64C9D8] hover:underline">
              Semua agenda →
            </Link>
          </div>
          <div className="space-y-3">
            {agendas.length === 0 ? (
              <div className="glass-card rounded-2xl p-5 text-sm text-[var(--text-secondary)]">
                Belum ada agenda mendatang yang dijadwalkan.
              </div>
            ) : (
              agendas.map((ag) => (
                <div key={ag.id} className="glass-card rounded-2xl p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span>{new Date(ag.start_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#9E1B45]/12 text-[#9E1B45] dark:text-[#64C9D8]">
                      {ag.is_online ? 'Online / Hybrid' : 'Luring'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base">{ag.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{ag.location}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Berita & Publikasi</h2>
            <Link to="/berita" className="text-sm font-semibold text-[#9E1B45] dark:text-[#64C9D8] hover:underline">
              Semua berita →
            </Link>
          </div>
          <div className="space-y-3">
            {articles.map((art) => (
              <Link
                key={art.id}
                to={`/berita/${art.slug}`}
                className="block glass-card rounded-2xl p-5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[#9E1B45] dark:text-[#64C9D8]">{art.category}</span>
                  <span>
                    {art.published_at
                      ? new Date(art.published_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })
                      : ''}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base">{art.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{art.excerpt}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
