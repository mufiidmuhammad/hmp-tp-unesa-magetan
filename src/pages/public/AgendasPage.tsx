import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, ExternalLink, MapPin, Video } from 'lucide-react';
import { ShareButton } from '../../components/ShareButton';
import { fetchAgendas } from '../../lib/dataService';
import { sanitizeUrl } from '../../lib/sanitize';
import type { Agenda, AgendaStatus } from '../../types/database';

const STATUS_LABELS: Record<AgendaStatus, string> = {
  upcoming: 'Akan Datang',
  ongoing: 'Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function AgendasPage() {
  const [searchParams] = useSearchParams();
  const highlightedId = searchParams.get('id');
  const [agendas, setAgendas] = useState<Agenda[]>([]);
  const [tab, setTab] = useState<'upcoming' | 'all'>('upcoming');

  useEffect(() => {
    fetchAgendas().then((data) => {
      setAgendas(data);
      if (highlightedId) {
        const target = data.find((a) => a.id === highlightedId);
        if (target && target.status !== 'upcoming' && target.status !== 'ongoing') {
          setTab('all');
        }
      }
    });
  }, [highlightedId]);

  useEffect(() => {
    if (!highlightedId || agendas.length === 0) return;
    const el = document.getElementById(`agenda-${highlightedId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightedId, agendas, tab]);

  const filtered = useMemo(
    () =>
      agendas.filter((a) =>
        tab === 'upcoming' ? a.status === 'upcoming' || a.status === 'ongoing' : true,
      ),
    [agendas, tab],
  );

  return (
    <div className="w-full px-[2cm] py-10 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold">Agenda & Kegiatan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Jadwal kegiatan, seminar, forum audiensi, dan acara HMP Teknologi Pendidikan.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('upcoming')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              tab === 'upcoming' ? 'btn-primary' : 'btn-glass'
            }`}
          >
            Mendatang
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              tab === 'all' ? 'btn-primary' : 'btn-glass'
            }`}
          >
            Semua Riwayat
          </button>
        </div>
      </header>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
            Belum ada agenda pada kategori ini.
          </div>
        ) : (
          filtered.map((ag) => {
            const regUrl = sanitizeUrl(ag.registration_url);
            const meetUrl = sanitizeUrl(ag.meeting_url);
            const isHighlighted = highlightedId === ag.id;
            return (
              <article
                key={ag.id}
                id={`agenda-${ag.id}`}
                className={`glass-card rounded-2xl p-6 space-y-3 ${
                  isHighlighted ? 'ring-2 ring-[#9E1B45] dark:ring-[#64C9D8]' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#9E1B45] dark:text-[#64C9D8]">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(ag.start_at).toLocaleString('id-ID', {
                      dateStyle: 'full',
                      timeStyle: 'short',
                    })}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#64C9D8]/18 font-medium">
                    {STATUS_LABELS[ag.status]}
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold">{ag.title}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{ag.description}</p>

                <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-secondary)] pt-1">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      {ag.is_online ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      {ag.location}
                    </span>
                    {regUrl && (
                      <a
                        href={regUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#9E1B45] dark:text-[#64C9D8] hover:underline"
                      >
                        Daftar Kegiatan <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {meetUrl && (
                      <a
                        href={meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#9E1B45] dark:text-[#64C9D8] hover:underline"
                      >
                        Tautan Pertemuan <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <ShareButton
                    url={`/agenda?id=${encodeURIComponent(ag.id)}`}
                    title={ag.title}
                    text={ag.description}
                  />
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
