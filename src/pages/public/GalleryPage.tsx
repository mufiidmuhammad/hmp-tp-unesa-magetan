import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { fetchGallery } from '../../lib/dataService';
import type { GalleryAlbum, GalleryPhoto } from '../../types/database';

export function GalleryPage() {
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('all');
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null);

  useEffect(() => {
    fetchGallery(false).then(({ albums: albs, photos: phs }) => {
      setAlbums(albs);
      setPhotos(phs);
    });
  }, []);

  const visiblePhotos =
    selectedAlbumId === 'all'
      ? photos
      : photos.filter((p) => p.album_id === selectedAlbumId);

  return (
    <div className="w-full px-[2cm] py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold">Galeri Dokumentasi</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Arsip visual kegiatan HMP Teknologi Pendidikan UNESA Kampus 5 Magetan.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedAlbumId('all')}
          className={`px-4 py-2 rounded-xl text-sm font-medium ${
            selectedAlbumId === 'all' ? 'btn-primary' : 'btn-glass'
          }`}
        >
          Semua Album
        </button>
        {albums.map((alb) => (
          <button
            key={alb.id}
            type="button"
            onClick={() => setSelectedAlbumId(alb.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${
              selectedAlbumId === alb.id ? 'btn-primary' : 'btn-glass'
            }`}
          >
            {alb.title}
          </button>
        ))}
      </div>

      {visiblePhotos.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
          Belum ada foto dokumentasi pada album ini.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePhotos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightbox(photo)}
              className="glass-card rounded-2xl overflow-hidden text-left group"
            >
              <img
                src={photo.image_url}
                alt={photo.caption || 'Dokumentasi HMP TP'}
                className="w-full h-56 object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              {photo.caption && (
                <div className="p-4 text-xs text-[var(--text-secondary)]">{photo.caption}</div>
              )}
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="glass-panel max-w-4xl w-full rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-glass)]">
              <span className="text-sm font-medium truncate">{lightbox.caption || 'Foto Dokumentasi'}</span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Tutup pratinjau"
                className="btn-glass p-1.5 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={lightbox.image_url} alt={lightbox.caption} className="w-full max-h-[75vh] object-contain bg-black/30" />
          </div>
        </div>
      )}
    </div>
  );
}
