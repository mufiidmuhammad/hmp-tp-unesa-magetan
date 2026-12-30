import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  addGalleryPhoto,
  deleteGalleryAlbum,
  deleteGalleryPhoto,
  fetchGallery,
  fetchPeriods,
  upsertGalleryAlbum,
} from '../../lib/dataService';
import { uploadPublicImage } from '../../lib/supabase';
import type { GalleryAlbum, GalleryPhoto, Period } from '../../types/database';

export function GalleryAdminPage() {
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [deleteAlbumTarget, setDeleteAlbumTarget] = useState<GalleryAlbum | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    const [{ albums: a, photos: p }, pers] = await Promise.all([fetchGallery(true), fetchPeriods()]);
    setAlbums(a);
    setPhotos(p);
    setPeriods(pers);
    if (!periodId && pers[0]) {
      setPeriodId((pers.find((x) => x.is_active) ?? pers[0]).id);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleCreateAlbum = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await upsertGalleryAlbum({
        period_id: periodId,
        title: title.trim(),
        slug: '',
        description: description.trim(),
        event_date: eventDate || null,
        cover_url: null,
        cover_storage_path: null,
        is_published: true,
      });
      setTitle('');
      setDescription('');
      setEventDate('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat album.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPhoto = async (albumId: string, file: File) => {
    setBusy(true);
    setError(null);
    try {
      const { publicUrl, storagePath } = await uploadPublicImage(`gallery/${albumId}`, file);
      await addGalleryPhoto({
        album_id: albumId,
        caption: file.name.replace(/\.[^.]+$/, ''),
        image_url: publicUrl,
        storage_path: storagePath,
        sort_order: photos.filter((p) => p.album_id === albumId).length + 1,
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePhoto = async (photo: GalleryPhoto) => {
    setBusy(true);
    try {
      await deleteGalleryPhoto(photo);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAlbum = async () => {
    if (!deleteAlbumTarget) return;
    setBusy(true);
    try {
      const albumPhotos = photos.filter((p) => p.album_id === deleteAlbumTarget.id);
      await deleteGalleryAlbum(deleteAlbumTarget, albumPhotos);
      setDeleteAlbumTarget(null);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Galeri Dokumentasi</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Foto diunggah dengan nama UUID ke bucket <code>public-media</code> (maks. 5 MB) dan dihapus otomatis saat dihapus.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-[#9E1B45]/15 border border-[#9E1B45]/40 px-4 py-3 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleCreateAlbum} className="glass-panel rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end text-sm">
        <label className="space-y-1">
          <span className="text-xs font-semibold">Judul Album Baru</span>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="input-glass" />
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
          <span className="text-xs font-semibold">Tanggal Kegiatan</span>
          <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="input-glass" />
        </label>
        <button type="submit" disabled={busy} className="btn-primary py-2.5 px-4 rounded-xl font-semibold inline-flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" /> Buat Album
        </button>
      </form>

      <div className="space-y-5">
        {albums.map((alb) => {
          const albPhotos = photos.filter((p) => p.album_id === alb.id);
          return (
            <section key={alb.id} className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg">{alb.title}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {albPhotos.length} foto • {alb.event_date ?? 'Tanpa tanggal'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="btn-glass px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Tambah Foto
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadPhoto(alb.id, f);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setDeleteAlbumTarget(alb)}
                    className="btn-glass p-2 rounded-xl text-[#9E1B45]"
                    aria-label="Hapus album"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {albPhotos.map((ph) => (
                  <div key={ph.id} className="relative group rounded-xl overflow-hidden border border-[var(--border-glass)]">
                    <img src={ph.image_url} alt={ph.caption} className="w-full h-32 object-cover" />
                    <button
                      type="button"
                      onClick={() => void handleDeletePhoto(ph)}
                      aria-label="Hapus foto"
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/65 text-white opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deleteAlbumTarget)}
        title="Hapus Album Galeri?"
        description={`Album "${deleteAlbumTarget?.title}" beserta seluruh foto di dalamnya akan dihapus permanen dari Storage.`}
        busy={busy}
        onConfirm={handleDeleteAlbum}
        onCancel={() => setDeleteAlbumTarget(null)}
      />
    </div>
  );
}
