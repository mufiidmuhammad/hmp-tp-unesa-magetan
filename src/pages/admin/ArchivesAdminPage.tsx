import { useEffect, useState, type FormEvent } from 'react';
import { Download, Lock, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAuth } from '../../contexts/AuthContext';
import {
  createArchiveRecord,
  deleteArchiveRecord,
  downloadArchiveFile,
  fetchArchives,
  fetchPeriods,
} from '../../lib/dataService';
import { allowedArchiveLevelsForWrite, hasPermission } from '../../lib/rbac';
import { uploadPrivateArchive } from '../../lib/supabase';
import type {
  ArchiveAccessLevel,
  ArchiveCategory,
  ArchiveRecord,
  Period,
} from '../../types/database';

const LEVEL_LABELS: Record<ArchiveAccessLevel, string> = {
  internal: 'Internal (Semua Admin Aktif)',
  secretary_and_super: 'Sekretaris & Super Admin',
  super_admin_only: 'Khusus Super Admin',
};

export function ArchivesAdminPage() {
  const { admin } = useAuth();
  const [archives, setArchives] = useState<ArchiveRecord[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [title, setTitle] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [category, setCategory] = useState<ArchiveCategory>('sk');
  const [accessLevel, setAccessLevel] = useState<ArchiveAccessLevel>('internal');
  const [periodId, setPeriodId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArchiveRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const canManage = hasPermission(admin, 'archives.manage');
  const writableLevels = allowedArchiveLevelsForWrite(admin);

  const loadAll = async () => {
    const [arcs, pers] = await Promise.all([fetchArchives(admin), fetchPeriods()]);
    setArchives(arcs);
    setPeriods(pers);
    if (!periodId && pers[0]) {
      setPeriodId((pers.find((p) => p.is_active) ?? pers[0]).id);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [admin]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setMessage('Pilih berkas arsip terlebih dahulu (PDF/DOCX/XLSX, maks. 20 MB).');
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const { storagePath } = await uploadPrivateArchive(periodId, file);
      await createArchiveRecord({
        period_id: periodId,
        title: title.trim(),
        document_number: docNumber.trim(),
        category,
        description: '',
        file_name: file.name,
        storage_path: storagePath,
        mime_type: file.type || 'application/pdf',
        file_size_bytes: file.size,
        access_level: accessLevel,
        uploaded_by: admin?.user_id ?? null,
        archived_at: new Date().toISOString().slice(0, 10),
      });
      setTitle('');
      setDocNumber('');
      setFile(null);
      await loadAll();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal mengunggah arsip.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (rec: ArchiveRecord) => {
    setMessage(null);
    try {
      const signed = await downloadArchiveFile(rec);
      if (signed) {
        window.open(signed, '_blank', 'noopener,noreferrer');
      } else {
        setMessage(`Mode Demo: tautan unduh bertanda tangan (signed URL) untuk "${rec.file_name}" aktif saat terhubung ke Supabase.`);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal mengunduh arsip.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteArchiveRecord(deleteTarget);
      setDeleteTarget(null);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Arsip Dokumen Privat</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Bucket privat <code>archives</code> (maks. 20 MB) mengikuti <code>access_level</code> dan tetap terjaga saat pergantian periode.
        </p>
      </div>

      {message && (
        <div className="rounded-xl bg-[#64C9D8]/15 border border-[#64C9D8]/35 px-4 py-3 text-xs">
          {message}
        </div>
      )}

      {canManage && (
        <form onSubmit={handleUpload} className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
          <h2 className="font-display font-bold text-base">Unggah Arsip Baru</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Judul Dokumen</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="input-glass" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Nomor Surat / Dokumen</span>
              <input value={docNumber} onChange={(e) => setDocNumber(e.target.value)} className="input-glass" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Periode</span>
              <select value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="input-glass">
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Kategori</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as ArchiveCategory)} className="input-glass">
                <option value="sk">SK</option>
                <option value="surat_masuk">Surat Masuk</option>
                <option value="surat_keluar">Surat Keluar</option>
                <option value="lpj">LPJ</option>
                <option value="notulen">Notulen</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Level Akses</span>
              <select
                value={accessLevel}
                onChange={(e) => setAccessLevel(e.target.value as ArchiveAccessLevel)}
                className="input-glass"
              >
                {writableLevels.map((lvl) => (
                  <option key={lvl} value={lvl}>{LEVEL_LABELS[lvl]}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Berkas (PDF/DOCX/XLSX, maks. 20 MB)</span>
              <input
                type="file"
                required
                accept=".pdf,.doc,.docx,.xlsx,.png,.jpg,.jpeg"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="input-glass text-xs"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl font-semibold inline-flex items-center gap-2">
              <Upload className="w-4 h-4" /> {busy ? 'Mengunggah...' : 'Simpan Arsip'}
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[var(--border-glass)] text-xs text-[var(--text-secondary)]">
            <tr>
              <th className="p-4">Dokumen</th>
              <th className="p-4">Kategori</th>
              <th className="p-4">Level Akses</th>
              <th className="p-4">Tanggal</th>
              <th className="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {archives.map((rec) => (
              <tr key={rec.id}>
                <td className="p-4">
                  <div className="font-semibold">{rec.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {rec.document_number || rec.file_name}
                  </div>
                </td>
                <td className="p-4 text-xs uppercase">{rec.category}</td>
                <td className="p-4 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#9E1B45]/12 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8]">
                    <Lock className="w-3 h-3" /> {LEVEL_LABELS[rec.access_level]}
                  </span>
                </td>
                <td className="p-4 text-xs">{rec.archived_at}</td>
                <td className="p-4 text-right space-x-1">
                  <button
                    type="button"
                    onClick={() => void handleDownload(rec)}
                    className="btn-glass p-2 rounded-lg"
                    aria-label="Unduh arsip"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rec)}
                      className="btn-glass p-2 rounded-lg text-[#9E1B45]"
                      aria-label="Hapus arsip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Arsip Privat?"
        description={`Dokumen "${deleteTarget?.title}" dan file di bucket privat archives akan dihapus permanen.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
