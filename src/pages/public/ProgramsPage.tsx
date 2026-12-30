import { useEffect, useMemo, useState } from 'react';
import { fetchDivisions, fetchPeriods, fetchWorkPrograms } from '../../lib/dataService';
import type { Division, Period, ProgramStatus, WorkProgram } from '../../types/database';

const STATUS_LABELS: Record<ProgramStatus, string> = {
  planned: 'Direncanakan',
  ongoing: 'Berjalan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function ProgramsPage() {
  const [programs, setPrograms] = useState<WorkProgram[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [periodId, setPeriodId] = useState('all');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    Promise.all([fetchWorkPrograms(), fetchPeriods(), fetchDivisions()]).then(
      ([progs, pers, divs]) => {
        setPrograms(progs);
        setPeriods(pers);
        setDivisions(divs);
      },
    );
  }, []);

  const divMap = useMemo(() => new Map(divisions.map((d) => [d.id, d.name])), [divisions]);

  const filtered = useMemo(
    () =>
      programs.filter((p) => {
        if (periodId !== 'all' && p.period_id !== periodId) return false;
        if (status !== 'all' && p.status !== status) return false;
        return true;
      }),
    [programs, periodId, status],
  );

  return (
    <div className="w-full px-[2cm] py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold">Program Kerja</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Daftar program kerja strategis tiap divisi (entitas terpisah dari jadwal agenda kegiatan).
        </p>
      </header>

      <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-3">
        <select
          value={periodId}
          onChange={(e) => setPeriodId(e.target.value)}
          className="input-glass sm:w-56 text-sm"
          aria-label="Filter periode program"
        >
          <option value="all">Semua Periode</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="input-glass sm:w-48 text-sm"
          aria-label="Filter status program"
        >
          <option value="all">Semua Status</option>
          {(Object.keys(STATUS_LABELS) as ProgramStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((prog) => (
          <article key={prog.id} className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#9E1B45] dark:text-[#64C9D8]">
                  {divMap.get(prog.division_id) ?? 'Divisi'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#64C9D8]/18 font-medium">
                  {STATUS_LABELS[prog.status]}
                </span>
              </div>
              <h2 className="font-display text-lg font-bold">{prog.title}</h2>
              <p className="text-sm text-[var(--text-secondary)]">{prog.summary}</p>
              {prog.pic_name && (
                <p className="text-xs text-[var(--text-secondary)] pt-1">
                  Penanggung Jawab: <span className="font-medium text-[var(--text-primary)]">{prog.pic_name}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Progres Realisasi</span>
                <span className="font-semibold">{prog.progress_percent}%</span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9E1B45] to-[#64C9D8]"
                  style={{ width: `${prog.progress_percent}%` }}
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
