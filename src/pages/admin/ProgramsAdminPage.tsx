import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  deleteWorkProgram,
  fetchDivisions,
  fetchPeriods,
  fetchWorkPrograms,
  upsertWorkProgram,
} from '../../lib/dataService';
import type { Division, Period, ProgramStatus, WorkProgram } from '../../types/database';

export function ProgramsAdminPage() {
  const [programs, setPrograms] = useState<WorkProgram[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [editing, setEditing] = useState<(Omit<WorkProgram, 'id'> & { id?: string }) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkProgram | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    const [p, pers, divs] = await Promise.all([fetchWorkPrograms(), fetchPeriods(), fetchDivisions()]);
    setPrograms(p);
    setPeriods(pers);
    setDivisions(divs);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const openCreate = () => {
    const activePeriod = periods.find((p) => p.is_active) ?? periods[0];
    setEditing({
      period_id: activePeriod?.id ?? '',
      division_id: divisions[0]?.id ?? '',
      title: '',
      slug: '',
      summary: '',
      objectives: '',
      target_audience: '',
      status: 'planned',
      progress_percent: 0,
      start_date: null,
      end_date: null,
      pic_name: '',
      cover_url: null,
      cover_storage_path: null,
      is_featured: false,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await upsertWorkProgram(editing);
      setEditing(null);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteWorkProgram(deleteTarget);
      setDeleteTarget(null);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Program Kerja</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Entitas terpisah dari Agenda Kegiatan untuk memantau target dan progres program tiap divisi.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2">
          <Plus className="w-4 h-4" /> Tambah Program
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Nama Program Kerja</span>
              <input
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Penanggung Jawab (PIC)</span>
              <input
                value={editing.pic_name}
                onChange={(e) => setEditing({ ...editing, pic_name: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Periode</span>
              <select
                value={editing.period_id}
                onChange={(e) => setEditing({ ...editing, period_id: e.target.value })}
                className="input-glass"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Divisi</span>
              <select
                value={editing.division_id}
                onChange={(e) => setEditing({ ...editing, division_id: e.target.value })}
                className="input-glass"
              >
                {divisions.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Status</span>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as ProgramStatus })}
                className="input-glass"
              >
                <option value="planned">Direncanakan</option>
                <option value="ongoing">Berjalan</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Progres ({editing.progress_percent}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={editing.progress_percent}
                onChange={(e) => setEditing({ ...editing, progress_percent: Number(e.target.value) })}
                className="w-full accent-[#9E1B45]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold">Ringkasan Program</span>
            <textarea
              rows={2}
              required
              value={editing.summary}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="input-glass"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={editing.is_featured}
              onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
            />
            Tampilkan sebagai Program Unggulan di Beranda
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-glass px-4 py-2 rounded-xl">
              Batal
            </button>
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl font-semibold">
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {programs.map((prog) => (
          <div key={prog.id} className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base">{prog.title}</h2>
                <p className="text-xs text-[var(--text-secondary)]">PIC: {prog.pic_name || '-'}</p>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => setEditing({ ...prog })} className="btn-glass p-2 rounded-lg" aria-label="Edit program">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setDeleteTarget(prog)} className="btn-glass p-2 rounded-lg text-[#9E1B45]" aria-label="Hapus program">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{prog.summary}</p>
            <div className="flex items-center justify-between text-xs">
              <span className="px-2 py-0.5 rounded-full bg-[#64C9D8]/18">{prog.status}</span>
              <span className="font-semibold">{prog.progress_percent}%</span>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Program Kerja?"
        description={`Program "${deleteTarget?.title}" akan dihapus permanen.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
