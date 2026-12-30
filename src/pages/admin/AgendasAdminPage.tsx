import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  deleteAgenda,
  fetchAgendas,
  fetchPeriods,
  fetchWorkPrograms,
  upsertAgenda,
} from '../../lib/dataService';
import type { Agenda, AgendaStatus, Period, WorkProgram } from '../../types/database';

export function AgendasAdminPage() {
  const [agendas, setAgendas] = useState<Agenda[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [programs, setPrograms] = useState<WorkProgram[]>([]);
  const [editing, setEditing] = useState<(Omit<Agenda, 'id'> & { id?: string }) | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Agenda | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    const [ags, pers, progs] = await Promise.all([fetchAgendas(), fetchPeriods(), fetchWorkPrograms()]);
    setAgendas(ags);
    setPeriods(pers);
    setPrograms(progs);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const openCreate = () => {
    const activePeriod = periods.find((p) => p.is_active) ?? periods[0];
    setEditing({
      period_id: activePeriod?.id ?? '',
      work_program_id: null,
      title: '',
      slug: '',
      description: '',
      location: 'UNESA Kampus 5 Magetan',
      is_online: false,
      meeting_url: null,
      registration_url: null,
      start_at: new Date().toISOString().slice(0, 16),
      end_at: null,
      status: 'upcoming',
      poster_url: null,
      poster_storage_path: null,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await upsertAgenda(editing);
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
      await deleteAgenda(deleteTarget);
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
          <h1 className="font-display text-2xl font-bold">Agenda & Kegiatan</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Jadwal kegiatan yang dapat berdiri sendiri atau ditautkan secara opsional ke Program Kerja.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2">
          <Plus className="w-4 h-4" /> Tambah Agenda
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Judul Agenda</span>
              <input
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Lokasi</span>
              <input
                required
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Waktu Mulai</span>
              <input
                type="datetime-local"
                required
                value={editing.start_at.slice(0, 16)}
                onChange={(e) => setEditing({ ...editing, start_at: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Status</span>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as AgendaStatus })}
                className="input-glass"
              >
                <option value="upcoming">Akan Datang</option>
                <option value="ongoing">Berlangsung</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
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
              <span className="text-xs font-semibold">Terkait Program Kerja (Opsional)</span>
              <select
                value={editing.work_program_id ?? ''}
                onChange={(e) => setEditing({ ...editing, work_program_id: e.target.value || null })}
                className="input-glass"
              >
                <option value="">— Tidak tertaut —</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">URL Pendaftaran (https://...)</span>
              <input
                type="url"
                value={editing.registration_url ?? ''}
                onChange={(e) => setEditing({ ...editing, registration_url: e.target.value || null })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">URL Pertemuan Online (https://...)</span>
              <input
                type="url"
                value={editing.meeting_url ?? ''}
                onChange={(e) => setEditing({ ...editing, meeting_url: e.target.value || null })}
                className="input-glass"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold">Deskripsi</span>
            <textarea
              rows={2}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="input-glass"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={editing.is_online}
              onChange={(e) => setEditing({ ...editing, is_online: e.target.checked })}
            />
            Kegiatan Online / Hybrid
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

      <div className="space-y-3">
        {agendas.map((ag) => (
          <div key={ag.id} className="glass-card rounded-2xl p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#9E1B45] dark:text-[#64C9D8] font-semibold">
                {new Date(ag.start_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} • {ag.status}
              </div>
              <h2 className="font-display font-bold text-base">{ag.title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">{ag.location}</p>
            </div>
            <div className="flex gap-1">
              <button type="button" onClick={() => setEditing({ ...ag })} className="btn-glass p-2 rounded-lg" aria-label="Edit agenda">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setDeleteTarget(ag)} className="btn-glass p-2 rounded-lg text-[#9E1B45]" aria-label="Hapus agenda">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Agenda?"
        description={`Agenda "${deleteTarget?.title}" akan dihapus permanen.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
