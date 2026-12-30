import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle2, Pencil, Plus, Search, Trash2, Upload, User } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  createPeriod,
  deleteOfficer,
  fetchDivisions,
  fetchOfficers,
  fetchPeriods,
  setActivePeriod,
  upsertOfficer,
} from '../../lib/dataService';
import { removeStorageObject, uploadPublicImage } from '../../lib/supabase';
import type { Division, Officer, Period } from '../../types/database';

interface OfficerFormState {
  id?: string;
  period_id: string;
  division_id: string;
  full_name: string;
  nim: string;
  position: string;
  cohort_year: string;
  bio: string;
  instagram: string;
  photo_url: string | null;
  photo_storage_path: string | null;
  is_core_leadership: boolean;
  sort_order: number;
  is_active: boolean;
}

interface PeriodFormState {
  name: string;
  cabinet_name: string;
  start_date: string;
  end_date: string;
  description: string;
  is_active: boolean;
}

const BPH_KEYWORDS = ['ketua', 'wakil', 'sekretaris', 'bendahara', 'kadep', 'wakadep', 'koor', 'kepala'];

function isBphOfficer(off: Officer): boolean {
  if (off.is_core_leadership) return true;
  const pos = off.position.trim().toLowerCase();
  return BPH_KEYWORDS.some((kw) => pos.includes(kw));
}

export function OfficersAdminPage() {
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [form, setForm] = useState<OfficerFormState | null>(null);
  const [periodForm, setPeriodForm] = useState<PeriodFormState | null>(null);
  const [filterPeriod, setFilterPeriod] = useState<string>('all');
  const [filterDivision, setFilterDivision] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Officer | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const loadAll = async () => {
    const [offs, pers, divs] = await Promise.all([
      fetchOfficers(true),
      fetchPeriods(),
      fetchDivisions(),
    ]);
    setOfficers(offs);
    setPeriods(pers);
    setDivisions(divs);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const divMap = useMemo(() => new Map(divisions.map((d) => [d.id, d.name])), [divisions]);
  const perMap = useMemo(
    () => new Map(periods.map((p) => [p.id, `${p.name} — ${p.cabinet_name}`])),
    [periods],
  );

  const filteredOfficers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return officers.filter((off) => {
      if (filterPeriod !== 'all' && off.period_id !== filterPeriod) return false;
      if (filterDivision === 'bph' && !isBphOfficer(off)) return false;
      if (filterDivision !== 'all' && filterDivision !== 'bph' && off.division_id !== filterDivision) {
        return false;
      }
      if (
        q &&
        !off.full_name.toLowerCase().includes(q) &&
        !off.position.toLowerCase().includes(q) &&
        !off.nim.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [officers, filterPeriod, filterDivision, searchQuery]);

  const scrollToForm = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const openCreatePeriod = () => {
    setForm(null);
    setFeedback(null);
    const nextYear = String(new Date().getFullYear() + 1);
    setPeriodForm({
      name: nextYear,
      cabinet_name: '',
      start_date: `${nextYear}-01-01`,
      end_date: `${nextYear}-12-31`,
      description: '',
      is_active: false,
    });
  };

  const handleCreatePeriod = async (e: FormEvent) => {
    e.preventDefault();
    if (!periodForm) return;
    setBusy(true);
    setFeedback(null);
    try {
      const created = await createPeriod({
        name: periodForm.name.trim(),
        cabinet_name: periodForm.cabinet_name.trim(),
        start_date: periodForm.start_date,
        end_date: periodForm.end_date,
        description: periodForm.description.trim(),
        is_active: periodForm.is_active,
      });
      setPeriodForm(null);
      setFilterPeriod(created.id);
      setFeedback(`Kabinet "${created.cabinet_name}" (${created.name}) berhasil ditambahkan.`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menambahkan kabinet baru.');
    } finally {
      setBusy(false);
    }
  };

  const handleActivatePeriod = async (periodId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await setActivePeriod(periodId);
      await loadAll();
      setFeedback('Periode aktif berhasil diperbarui.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengaktifkan periode.');
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    setPeriodForm(null);
    setFeedback(null);
    const preferredPeriod =
      (filterPeriod !== 'all' ? periods.find((p) => p.id === filterPeriod) : undefined) ??
      periods.find((p) => p.is_active) ??
      periods[0];
    setForm({
      period_id: preferredPeriod?.id ?? '',
      division_id:
        filterDivision !== 'all' && filterDivision !== 'bph'
          ? filterDivision
          : (divisions[0]?.id ?? ''),
      full_name: '',
      nim: '',
      position: '',
      cohort_year: String(new Date().getFullYear()),
      bio: '',
      instagram: '',
      photo_url: null,
      photo_storage_path: null,
      is_core_leadership: false,
      sort_order: officers.length + 1,
      is_active: true,
    });
    scrollToForm();
  };

  const openEdit = (off: Officer) => {
    setPeriodForm(null);
    setFeedback(null);
    setForm({
      id: off.id,
      period_id: off.period_id,
      division_id: off.division_id,
      full_name: off.full_name,
      nim: off.nim,
      position: off.position,
      cohort_year: off.cohort_year ? String(off.cohort_year) : '',
      bio: off.bio,
      instagram: off.social_links?.instagram ?? '',
      photo_url: off.photo_url,
      photo_storage_path: off.photo_storage_path,
      is_core_leadership: off.is_core_leadership,
      sort_order: off.sort_order,
      is_active: off.is_active,
    });
    scrollToForm();
  };

  const handlePhotoUpload = async (file: File) => {
    if (!form) return;
    setBusy(true);
    setFeedback(null);
    try {
      const oldPath = form.photo_storage_path;
      const { publicUrl, storagePath } = await uploadPublicImage('officers', file);
      setForm({ ...form, photo_url: publicUrl, photo_storage_path: storagePath });
      if (oldPath) await removeStorageObject('public-media', oldPath);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setFeedback(null);
    try {
      await upsertOfficer({
        id: form.id,
        period_id: form.period_id,
        division_id: form.division_id,
        full_name: form.full_name.trim(),
        nim: form.nim.trim(),
        position: form.position.trim(),
        cohort_year: form.cohort_year ? Number(form.cohort_year) : null,
        bio: form.bio.trim(),
        photo_url: form.photo_url,
        photo_storage_path: form.photo_storage_path,
        social_links: form.instagram.trim() ? { instagram: form.instagram.trim() } : {},
        is_core_leadership: form.is_core_leadership,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
      });
      setForm(null);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menyimpan data fungsionaris.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteOfficer(deleteTarget);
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
          <h1 className="font-display text-2xl font-bold">Manajemen Fungsionaris</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Foto disimpan dengan nama file UUID dan dihapus otomatis dari Storage saat data dihapus.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openCreatePeriod}
            className="btn-glass px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            <CalendarPlus className="w-4 h-4 text-[#9E1B45] dark:text-[#64C9D8]" /> Tambah Kabinet
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="btn-primary px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Tambah Fungsionaris
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#64C9D8]/15 border border-[#64C9D8]/40 px-4 py-3 text-xs">
          {feedback}
        </div>
      )}

      {periodForm && (
        <form onSubmit={handleCreatePeriod} className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Tambah Kabinet / Periode Baru</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Tahun / Nama Periode</span>
              <input
                required
                value={periodForm.name}
                onChange={(e) => setPeriodForm({ ...periodForm, name: e.target.value })}
                placeholder="Contoh: 2027"
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Nama Kabinet</span>
              <input
                required
                value={periodForm.cabinet_name}
                onChange={(e) => setPeriodForm({ ...periodForm, cabinet_name: e.target.value })}
                placeholder="Contoh: Kabinet Cakrawala"
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Tanggal Mulai</span>
              <input
                type="date"
                required
                value={periodForm.start_date}
                onChange={(e) => setPeriodForm({ ...periodForm, start_date: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Tanggal Berakhir</span>
              <input
                type="date"
                required
                value={periodForm.end_date}
                onChange={(e) => setPeriodForm({ ...periodForm, end_date: e.target.value })}
                className="input-glass"
              />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="text-xs font-semibold">Keterangan / Dasar SK</span>
            <textarea
              rows={2}
              value={periodForm.description}
              onChange={(e) => setPeriodForm({ ...periodForm, description: e.target.value })}
              placeholder="Opsional"
              className="input-glass"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={periodForm.is_active}
              onChange={(e) => setPeriodForm({ ...periodForm, is_active: e.target.checked })}
            />
            Jadikan periode aktif sekarang
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPeriodForm(null)} className="btn-glass px-4 py-2 rounded-xl text-sm">
              Batal
            </button>
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl text-sm font-semibold">
              {busy ? 'Menyimpan...' : 'Simpan Kabinet'}
            </button>
          </div>
        </form>
      )}

      {form && (
        <form ref={formRef} onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">
            {form.id ? 'Ubah Data Fungsionaris' : 'Tambah Fungsionaris Baru'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Nama Lengkap</span>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">NIM (Opsional)</span>
              <input
                value={form.nim}
                onChange={(e) => setForm({ ...form, nim: e.target.value })}
                placeholder="Kosongkan jika belum diisi"
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Jabatan</span>
              <input
                required
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Angkatan</span>
              <input
                type="number"
                value={form.cohort_year}
                onChange={(e) => setForm({ ...form, cohort_year: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Periode / Kabinet</span>
              <select
                value={form.period_id}
                onChange={(e) => setForm({ ...form, period_id: e.target.value })}
                className="input-glass"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.cabinet_name} {p.is_active ? '(Aktif)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Divisi</span>
              <select
                value={form.division_id}
                onChange={(e) => setForm({ ...form, division_id: e.target.value })}
                className="input-glass"
              >
                {divisions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Tautan Instagram (https://...)</span>
              <input
                type="url"
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="https://instagram.com/username"
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Foto Profil (maks. 5 MB)</span>
              <div className="flex items-center gap-2">
                <label className="btn-glass px-3 py-2 rounded-xl text-xs font-medium cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Pilih Gambar
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePhotoUpload(f);
                    }}
                  />
                </label>
                {form.photo_url && <span className="text-xs text-[#64C9D8]">Foto siap</span>}
              </div>
            </label>
          </div>

          <label className="block space-y-1 text-sm">
            <span className="text-xs font-semibold">Bio Singkat</span>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="input-glass"
            />
          </label>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_core_leadership}
                onChange={(e) => setForm({ ...form, is_core_leadership: e.target.checked })}
              />
              Pengurus Inti (BPH)
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Tampilkan di halaman publik
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setForm(null)} className="btn-glass px-4 py-2 rounded-xl text-sm">
              Batal
            </button>
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl text-sm font-semibold">
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3 items-center flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau jabatan..."
              className="input-glass pl-9 text-sm"
            />
          </div>
          <select
            value={filterPeriod}
            onChange={(e) => setFilterPeriod(e.target.value)}
            className="input-glass sm:w-64 text-sm"
            aria-label="Filter kabinet atau periode"
          >
            <option value="all">Semua Kabinet / Periode</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.cabinet_name} {p.is_active ? '(Aktif)' : ''}
              </option>
            ))}
          </select>
          <select
            value={filterDivision}
            onChange={(e) => setFilterDivision(e.target.value)}
            className="input-glass sm:w-60 text-sm"
            aria-label="Filter divisi"
          >
            <option value="all">Semua Divisi</option>
            <option value="bph">BPH</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        {filterPeriod !== 'all' && !periods.find((p) => p.id === filterPeriod)?.is_active && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleActivatePeriod(filterPeriod)}
            className="btn-glass px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#64C9D8]" />
            Aktifkan Kabinet Ini
          </button>
        )}
      </div>

      <div className="glass-panel rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[var(--border-glass)] text-xs text-[var(--text-secondary)]">
            <tr>
              <th className="p-4">Fungsionaris</th>
              <th className="p-4">Jabatan & Divisi</th>
              <th className="p-4">Periode</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {filteredOfficers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                  Belum ada data fungsionaris pada filter yang dipilih.
                </td>
              </tr>
            ) : (
              filteredOfficers.map((off) => (
              <tr key={off.id}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    {off.photo_url ? (
                      <img src={off.photo_url} alt={off.full_name} className="w-10 h-10 rounded-xl object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#9E1B45]/12 text-[#9E1B45] flex items-center justify-center">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <div>
                      <div className="font-semibold">{off.full_name}</div>
                      <div className="text-xs text-[var(--text-secondary)]">{off.nim}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div>{off.position}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{divMap.get(off.division_id)}</div>
                </td>
                <td className="p-4 text-xs">{perMap.get(off.period_id)}</td>
                <td className="p-4 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded-full font-medium ${
                      off.is_active ? 'bg-[#64C9D8]/20' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    {off.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="p-4 text-right space-x-1">
                  <button
                    type="button"
                    onClick={() => openEdit(off)}
                    aria-label="Edit fungsionaris"
                    className="btn-glass p-2 rounded-lg"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(off)}
                    aria-label="Hapus fungsionaris"
                    className="btn-glass p-2 rounded-lg text-[#9E1B45]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Fungsionaris?"
        description={`Data "${deleteTarget?.full_name}" beserta foto di Storage akan dihapus permanen.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
