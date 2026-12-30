import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_REF') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY'),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const MAX_PUBLIC_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_ARCHIVE_BYTES = 20 * 1024 * 1024; // 20 MB

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

/**
 * Nama file acak UUID mencegah enumerasi draft di bucket `public-media`.
 */
export function buildUuidStoragePath(folder: string, originalName: string): string {
  const ext = originalName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const uuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${folder}/${uuid}.${ext}`;
}

async function compressImageForDemo(file: File, maxDimension = 960): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat gambar untuk pratinjau.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia.');
    ctx.drawImage(img, 0, 0, width, height);

    const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    return canvas.toDataURL(outputType, 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadPublicImage(
  folder: string,
  file: File,
): Promise<{ publicUrl: string; storagePath: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Format gambar harus JPG, PNG, WebP, atau AVIF.');
  }
  if (file.size > MAX_PUBLIC_IMAGE_BYTES) {
    throw new Error('Ukuran gambar melebihi batas 5 MB.');
  }

  const storagePath = buildUuidStoragePath(folder, file.name);

  if (!supabase) {
    // Mode demo: kompres gambar agar muat di kuota localStorage (~5 MB)
    const maxDim = folder === 'officers' ? 600 : 1080;
    const dataUrl = await compressImageForDemo(file, maxDim);
    return { publicUrl: dataUrl, storagePath };
  }

  const { error } = await supabase.storage
    .from('public-media')
    .upload(storagePath, file, { contentType: file.type, upsert: false });

  if (error) {
    throw new Error(`Gagal mengunggah gambar: ${error.message}`);
  }

  const { data } = supabase.storage.from('public-media').getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}

export async function uploadPrivateArchive(
  periodId: string,
  file: File,
): Promise<{ storagePath: string }> {
  if (file.size > MAX_ARCHIVE_BYTES) {
    throw new Error('Ukuran arsip melebihi batas 20 MB.');
  }

  const storagePath = buildUuidStoragePath(`period-${periodId}`, file.name);

  if (!supabase) {
    return { storagePath };
  }

  const { error } = await supabase.storage
    .from('archives')
    .upload(storagePath, file, { contentType: file.type || 'application/octet-stream', upsert: false });

  if (error) {
    throw new Error(`Gagal mengunggah arsip: ${error.message}`);
  }

  return { storagePath };
}

export async function removeStorageObject(bucket: 'public-media' | 'archives', storagePath: string | null): Promise<void> {
  if (!storagePath || !supabase) return;
  const { error } = await supabase.storage.from(bucket).remove([storagePath]);
  if (error) {
    console.warn(`Gagal menghapus file ${storagePath} di bucket ${bucket}:`, error.message);
  }
}

export async function createArchiveSignedUrl(storagePath: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from('archives').createSignedUrl(storagePath, 120);
  if (error) {
    throw new Error(`Gagal membuat tautan unduh arsip: ${error.message}`);
  }
  return data.signedUrl;
}
