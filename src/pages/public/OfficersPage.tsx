import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, User } from 'lucide-react';
import { fetchDivisions, fetchOfficers, fetchPeriods, fetchSiteSettings } from '../../lib/dataService';
import { formatPublicNim, sanitizeUrl } from '../../lib/sanitize';
import type { Division, NimDisplayMode, Officer, Period } from '../../types/database';

const LEADERSHIP_KEYWORDS = [
  'ketua',
  'wakil',
  'sekretaris',
  'bendahara',
  'kadep',
  'wakadep',
  'koor',
  'kepala',
];

function isBphMember(officer: Officer): boolean {
  if (officer.is_core_leadership) return true;
  const pos = officer.position.trim().toLowerCase();
  return LEADERSHIP_KEYWORDS.some((kw) => pos.includes(kw));
}

export function OfficersPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [nimMode, setNimMode] = useState<NimDisplayMode>('masked');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [selectedDivision, setSelectedDivision] = useState<string>('bph');

  useEffect(() => {
    Promise.all([fetchPeriods(), fetchDivisions(), fetchOfficers(false), fetchSiteSettings(null)]).then(
      ([per, div, off, settings]) => {
        setPeriods(per);
        setDivisions(div);
        setOfficers(off);
        setNimMode(settings['officers.nim_display_mode'] ?? 'masked');
        const active = per.find((p) => p.is_active);
        if (active) setSelectedPeriod(active.id);
      },
    );
  }, []);

  const divisionMap = useMemo(
    () => new Map(divisions.map((d) => [d.id, d.name])),
    [divisions],
  );

  const filtered = useMemo(
    () =>
      officers.filter((o) => {
        if (selectedPeriod !== 'all' && o.period_id !== selectedPeriod) return false;
        if (selectedDivision === 'bph') return isBphMember(o);
        if (selectedDivision !== 'all' && o.division_id !== selectedDivision) return false;
        return true;
      }),
    [officers, selectedPeriod, selectedDivision],
  );

  return (
    <div className="w-full px-[2cm] py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold">Struktur Fungsionaris</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Pengurus HMP Teknologi Pendidikan UNESA Kampus 5 Magetan berdasarkan periode dan divisi.
        </p>
      </header>

      <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="input-glass sm:w-56 text-sm"
          aria-label="Filter periode"
        >
          <option value="all">Semua Periode</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {p.cabinet_name} {p.is_active ? '(Aktif)' : ''}
            </option>
          ))}
        </select>

        <select
          value={selectedDivision}
          onChange={(e) => setSelectedDivision(e.target.value)}
          className="input-glass sm:w-64 text-sm"
          aria-label="Filter divisi"
        >
          <option value="bph">BPH</option>
          <option value="all">Semua Divisi</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
          Belum ada data fungsionaris pada filter yang dipilih.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((officer) => {
            const displayNim = formatPublicNim(officer.nim, nimMode);
            const igUrl = sanitizeUrl(officer.social_links?.instagram);
            return (
              <article key={officer.id} className="glass-card rounded-2xl p-5 flex gap-4 items-start">
                {officer.photo_url ? (
                  <img
                    src={officer.photo_url}
                    alt={officer.full_name}
                    className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[var(--border-glass)]"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#9E1B45]/12 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8] flex items-center justify-center shrink-0">
                    <User className="w-7 h-7" />
                  </div>
                )}
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-semibold text-[#9E1B45] dark:text-[#64C9D8]">
                    {divisionMap.get(officer.division_id) ?? 'Divisi'}
                  </div>
                  <h2 className="font-display font-bold text-base truncate">{officer.full_name}</h2>
                  <div className="text-xs font-medium">{officer.position}</div>
                  {displayNim && (
                    <div className="text-xs text-[var(--text-secondary)]">NIM: {displayNim}</div>
                  )}
                  {officer.bio && (
                    <p className="text-xs text-[var(--text-secondary)] pt-1 line-clamp-2">
                      {officer.bio}
                    </p>
                  )}
                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#9E1B45] dark:text-[#64C9D8] pt-1 hover:underline"
                    >
                      Instagram <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
