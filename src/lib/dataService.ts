import {
  createArchiveSignedUrl,
  isSupabaseConfigured,
  removeStorageObject,
  supabase,
} from './supabase';
import { INITIAL_DEMO_STORE, type DemoStoreState } from './seedData';
import { sanitizeArticleHtml, sanitizeSocialLinks, sanitizeUrl, slugify } from './sanitize';
import { canAccessArchive, hasPermission } from './rbac';
import type {
  AdminUser,
  Agenda,
  ArchiveRecord,
  Article,
  DashboardCounts,
  Division,
  GalleryAlbum,
  GalleryPhoto,
  Officer,
  OrganizationProfile,
  Period,
  RoleCode,
  SiteSettingsMap,
  WorkProgram,
} from '../types/database';

const DEMO_STORAGE_KEY = 'hmp_tp_unesa_demo_store_v4';
const LEGACY_DEMO_KEYS = [
  'hmp_tp_unesa_demo_store_v1',
  'hmp_tp_unesa_demo_store_v2',
  'hmp_tp_unesa_demo_store_v3',
];

function clearLegacyDemoKeys(): void {
  if (typeof window === 'undefined') return;
  for (const key of LEGACY_DEMO_KEYS) {
    window.localStorage.removeItem(key);
  }
}

function loadDemoStore(): DemoStoreState {
  if (typeof window === 'undefined') return structuredClone(INITIAL_DEMO_STORE);
  clearLegacyDemoKeys();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_DEMO_STORE);
    return JSON.parse(raw) as DemoStoreState;
  } catch {
    return structuredClone(INITIAL_DEMO_STORE);
  }
}

function saveDemoStore(store: DemoStoreState): void {
  if (typeof window === 'undefined') return;
  clearLegacyDemoKeys();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  } catch {
    throw new Error(
      'Penyimpanan lokal browser penuh (batas ~5 MB pada Mode Demo). Gunakan gambar berukuran lebih kecil atau hubungkan Supabase untuk penyimpanan cloud.',
    );
  }
}

function newId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------------------------------------------------------
// Profile & Settings
// ---------------------------------------------------------------------------
export async function fetchOrganizationProfile(): Promise<OrganizationProfile> {
  if (!supabase) return loadDemoStore().profile;
  const { data, error } = await supabase
    .from('organization_profile')
    .select('*')
    .eq('id', 1)
    .single();
  if (error) throw new Error(error.message);
  return data as OrganizationProfile;
}

export async function saveOrganizationProfile(
  patch: Partial<OrganizationProfile>,
): Promise<OrganizationProfile> {
  const safePatch: Partial<OrganizationProfile> = {
    ...patch,
    ...(patch.social_links ? { social_links: sanitizeSocialLinks(patch.social_links) } : {}),
    ...(patch.logo_url !== undefined ? { logo_url: sanitizeUrl(patch.logo_url) } : {}),
    ...(patch.unesa_logo_url !== undefined
      ? { unesa_logo_url: sanitizeUrl(patch.unesa_logo_url) }
      : {}),
  };

  if (!supabase) {
    const store = loadDemoStore();
    store.profile = { ...store.profile, ...safePatch };
    saveDemoStore(store);
    return store.profile;
  }

  const { data, error } = await supabase
    .from('organization_profile')
    .update(safePatch)
    .eq('id', 1)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as OrganizationProfile;
}

export async function fetchSiteSettings(
  currentAdmin?: Pick<AdminUser, 'role_code' | 'is_active'> | null,
): Promise<SiteSettingsMap> {
  if (!supabase) {
    const settings = { ...loadDemoStore().settings };
    if (!hasPermission(currentAdmin, 'aspirations.view_private_sheet')) {
      delete settings['aspirasi.sheets_url'];
    }
    return settings;
  }

  const { data, error } = await supabase.from('site_settings').select('key, value');
  if (error) throw new Error(error.message);

  const map: SiteSettingsMap = {
    'aspirasi.form_url': '',
    'aspirasi.collects_identity': true,
    'aspirasi.identity_notice':
      'Formulir aspirasi mengumpulkan identitas mahasiswa untuk verifikasi dan tindak lanjut resmi HMP.',
    'officers.nim_display_mode': 'masked',
  };

  for (const row of data ?? []) {
    const key = row.key as keyof SiteSettingsMap;
    (map as unknown as Record<string, unknown>)[key] = row.value;
  }
  return map;
}

export async function upsertSiteSetting<K extends keyof SiteSettingsMap>(
  key: K,
  value: SiteSettingsMap[K],
  isPublic: boolean,
): Promise<void> {
  if (
    (key === 'aspirasi.form_url' || key === 'aspirasi.sheets_url') &&
    typeof value === 'string' &&
    value.trim() !== '' &&
    !sanitizeUrl(value)
  ) {
    throw new Error('URL harus menggunakan skema https:// atau http:// yang valid.');
  }

  if (!supabase) {
    const store = loadDemoStore();
    (store.settings as unknown as Record<string, unknown>)[key] = value;
    saveDemoStore(store);
    return;
  }

  const { error } = await supabase.from('site_settings').upsert({
    key,
    value,
    is_public: isPublic,
  });
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Periods & Divisions
// ---------------------------------------------------------------------------
export async function fetchPeriods(): Promise<Period[]> {
  if (!supabase) {
    return [...loadDemoStore().periods].sort((a, b) => b.start_date.localeCompare(a.start_date));
  }
  const { data, error } = await supabase
    .from('periods')
    .select('*')
    .order('start_date', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Period[];
}

export async function createPeriod(input: Omit<Period, 'id'>): Promise<Period> {
  if (!supabase) {
    const store = loadDemoStore();
    if (input.is_active) {
      store.periods = store.periods.map((p) => ({ ...p, is_active: false }));
    }
    const created: Period = { id: newId(), ...input };
    store.periods.unshift(created);
    if (created.is_active) store.profile.active_period_id = created.id;
    saveDemoStore(store);
    return created;
  }

  if (input.is_active) {
    await supabase.from('periods').update({ is_active: false }).eq('is_active', true);
  }
  const { data, error } = await supabase.from('periods').insert(input).select('*').single();
  if (error) throw new Error(error.message);
  if (input.is_active) {
    await supabase.from('organization_profile').update({ active_period_id: data.id }).eq('id', 1);
  }
  return data as Period;
}

export async function setActivePeriod(periodId: string): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.periods = store.periods.map((p) => ({ ...p, is_active: p.id === periodId }));
    store.profile.active_period_id = periodId;
    saveDemoStore(store);
    return;
  }
  await supabase.from('periods').update({ is_active: false }).eq('is_active', true);
  const { error } = await supabase.from('periods').update({ is_active: true }).eq('id', periodId);
  if (error) throw new Error(error.message);
  await supabase.from('organization_profile').update({ active_period_id: periodId }).eq('id', 1);
}

export async function fetchDivisions(): Promise<Division[]> {
  if (!supabase) {
    return [...loadDemoStore().divisions].sort((a, b) => a.sort_order - b.sort_order);
  }
  const { data, error } = await supabase.from('divisions').select('*').order('sort_order');
  if (error) throw new Error(error.message);
  return (data ?? []) as Division[];
}

// ---------------------------------------------------------------------------
// Officers (Fungsionaris)
// ---------------------------------------------------------------------------
export async function fetchOfficers(includeInactive = false): Promise<Officer[]> {
  if (!supabase) {
    const rows = loadDemoStore().officers;
    return rows
      .filter((o) => includeInactive || o.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
  }
  let query = supabase.from('officers').select('*').order('sort_order');
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Officer[];
}

export async function upsertOfficer(
  input: Omit<Officer, 'id'> & { id?: string },
): Promise<Officer> {
  const payload = {
    ...input,
    social_links: sanitizeSocialLinks(input.social_links),
    photo_url: sanitizeUrl(input.photo_url) ?? input.photo_url,
  };

  if (!supabase) {
    const store = loadDemoStore();
    if (input.id) {
      const idx = store.officers.findIndex((o) => o.id === input.id);
      if (idx >= 0) {
        const updated: Officer = { ...store.officers[idx], ...payload, id: input.id };
        store.officers[idx] = updated;
        saveDemoStore(store);
        return updated;
      }
    }
    const created: Officer = { ...payload, id: newId() };
    store.officers.push(created);
    saveDemoStore(store);
    return created;
  }

  if (input.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('officers')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Officer;
  }

  const { id: _unused, ...insertBody } = payload;
  const { data, error } = await supabase.from('officers').insert(insertBody).select('*').single();
  if (error) throw new Error(error.message);
  return data as Officer;
}

export async function deleteOfficer(officer: Officer): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.officers = store.officers.filter((o) => o.id !== officer.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('officers').delete().eq('id', officer.id);
  if (error) throw new Error(error.message);
  await removeStorageObject('public-media', officer.photo_storage_path);
}

// ---------------------------------------------------------------------------
// Articles (Berita & Artikel — wajib sanitasi DOMPurify)
// ---------------------------------------------------------------------------
export async function fetchArticles(includeUnpublished = false): Promise<Article[]> {
  if (!supabase) {
    return loadDemoStore()
      .articles.filter((a) => includeUnpublished || a.status === 'published')
      .sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at));
  }
  let query = supabase.from('articles').select('*').order('created_at', { ascending: false });
  if (!includeUnpublished) query = query.eq('status', 'published');
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Article[];
}

export async function fetchArticleBySlug(slug: string): Promise<Article | null> {
  if (!supabase) {
    return loadDemoStore().articles.find((a) => a.slug === slug && a.status === 'published') ?? null;
  }
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Article | null;
}

export async function upsertArticle(
  input: Omit<Article, 'id' | 'created_at' | 'updated_at'> & { id?: string },
): Promise<Article> {
  const cleanHtml = sanitizeArticleHtml(input.content_html);
  const now = new Date().toISOString();
  const safeSlug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title);
  const publishedAt =
    input.status === 'published' ? input.published_at ?? now : input.published_at;

  const payload = {
    ...input,
    slug: safeSlug || `artikel-${Date.now()}`,
    content_html: cleanHtml,
    published_at: publishedAt,
  };

  if (!supabase) {
    const store = loadDemoStore();
    if (input.id) {
      const idx = store.articles.findIndex((a) => a.id === input.id);
      if (idx >= 0) {
        const updated: Article = {
          ...store.articles[idx],
          ...payload,
          id: input.id,
          updated_at: now,
        };
        store.articles[idx] = updated;
        saveDemoStore(store);
        return updated;
      }
    }
    const created: Article = {
      ...payload,
      id: newId(),
      created_at: now,
      updated_at: now,
    };
    store.articles.unshift(created);
    saveDemoStore(store);
    return created;
  }

  if (input.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('articles')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Article;
  }

  const { id: _unused, ...insertBody } = payload;
  const { data, error } = await supabase.from('articles').insert(insertBody).select('*').single();
  if (error) throw new Error(error.message);
  return data as Article;
}

export async function deleteArticle(article: Article): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.articles = store.articles.filter((a) => a.id !== article.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('articles').delete().eq('id', article.id);
  if (error) throw new Error(error.message);
  await removeStorageObject('public-media', article.cover_storage_path);
}

// ---------------------------------------------------------------------------
// Work Programs (Program Kerja)
// ---------------------------------------------------------------------------
export async function fetchWorkPrograms(): Promise<WorkProgram[]> {
  if (!supabase) return loadDemoStore().programs;
  const { data, error } = await supabase
    .from('work_programs')
    .select('*')
    .order('is_featured', { ascending: false })
    .order('start_date', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as WorkProgram[];
}

export async function upsertWorkProgram(
  input: Omit<WorkProgram, 'id'> & { id?: string },
): Promise<WorkProgram> {
  const payload = {
    ...input,
    slug: input.slug?.trim() ? slugify(input.slug) : slugify(input.title),
    progress_percent: Math.min(100, Math.max(0, Math.round(input.progress_percent))),
  };

  if (!supabase) {
    const store = loadDemoStore();
    if (input.id) {
      const idx = store.programs.findIndex((p) => p.id === input.id);
      if (idx >= 0) {
        const updated: WorkProgram = { ...store.programs[idx], ...payload, id: input.id };
        store.programs[idx] = updated;
        saveDemoStore(store);
        return updated;
      }
    }
    const created: WorkProgram = { ...payload, id: newId() };
    store.programs.unshift(created);
    saveDemoStore(store);
    return created;
  }

  if (input.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('work_programs')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as WorkProgram;
  }
  const { id: _unused, ...insertBody } = payload;
  const { data, error } = await supabase
    .from('work_programs')
    .insert(insertBody)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as WorkProgram;
}

export async function deleteWorkProgram(program: WorkProgram): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.programs = store.programs.filter((p) => p.id !== program.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('work_programs').delete().eq('id', program.id);
  if (error) throw new Error(error.message);
  await removeStorageObject('public-media', program.cover_storage_path);
}

// ---------------------------------------------------------------------------
// Agendas (Agenda & Kegiatan — terpisah dari Program Kerja)
// ---------------------------------------------------------------------------
export async function fetchAgendas(): Promise<Agenda[]> {
  if (!supabase) {
    return [...loadDemoStore().agendas].sort((a, b) => b.start_at.localeCompare(a.start_at));
  }
  const { data, error } = await supabase
    .from('agendas')
    .select('*')
    .order('start_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Agenda[];
}

export async function upsertAgenda(input: Omit<Agenda, 'id'> & { id?: string }): Promise<Agenda> {
  const payload = {
    ...input,
    slug: input.slug?.trim() ? slugify(input.slug) : slugify(input.title),
    meeting_url: sanitizeUrl(input.meeting_url),
    registration_url: sanitizeUrl(input.registration_url),
  };

  if (!supabase) {
    const store = loadDemoStore();
    if (input.id) {
      const idx = store.agendas.findIndex((a) => a.id === input.id);
      if (idx >= 0) {
        const updated: Agenda = { ...store.agendas[idx], ...payload, id: input.id };
        store.agendas[idx] = updated;
        saveDemoStore(store);
        return updated;
      }
    }
    const created: Agenda = { ...payload, id: newId() };
    store.agendas.unshift(created);
    saveDemoStore(store);
    return created;
  }

  if (input.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('agendas')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Agenda;
  }
  const { id: _unused, ...insertBody } = payload;
  const { data, error } = await supabase.from('agendas').insert(insertBody).select('*').single();
  if (error) throw new Error(error.message);
  return data as Agenda;
}

export async function deleteAgenda(agenda: Agenda): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.agendas = store.agendas.filter((a) => a.id !== agenda.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('agendas').delete().eq('id', agenda.id);
  if (error) throw new Error(error.message);
  await removeStorageObject('public-media', agenda.poster_storage_path);
}

// ---------------------------------------------------------------------------
// Gallery Albums & Photos
// ---------------------------------------------------------------------------
export async function fetchGallery(includeDraft = false): Promise<{
  albums: GalleryAlbum[];
  photos: GalleryPhoto[];
}> {
  if (!supabase) {
    const store = loadDemoStore();
    const albums = store.albums.filter((a) => includeDraft || a.is_published);
    const albumIds = new Set(albums.map((a) => a.id));
    const photos = store.photos.filter((p) => albumIds.has(p.album_id));
    return { albums, photos };
  }
  let albumQuery = supabase.from('gallery_albums').select('*').order('event_date', { ascending: false });
  if (!includeDraft) albumQuery = albumQuery.eq('is_published', true);
  const [{ data: albums, error: aErr }, { data: photos, error: pErr }] = await Promise.all([
    albumQuery,
    supabase.from('gallery_photos').select('*').order('sort_order'),
  ]);
  if (aErr) throw new Error(aErr.message);
  if (pErr) throw new Error(pErr.message);
  return { albums: (albums ?? []) as GalleryAlbum[], photos: (photos ?? []) as GalleryPhoto[] };
}

export async function upsertGalleryAlbum(
  input: Omit<GalleryAlbum, 'id'> & { id?: string },
): Promise<GalleryAlbum> {
  const payload = {
    ...input,
    slug: input.slug?.trim() ? slugify(input.slug) : slugify(input.title),
  };
  if (!supabase) {
    const store = loadDemoStore();
    if (input.id) {
      const idx = store.albums.findIndex((a) => a.id === input.id);
      if (idx >= 0) {
        const updated: GalleryAlbum = { ...store.albums[idx], ...payload, id: input.id };
        store.albums[idx] = updated;
        saveDemoStore(store);
        return updated;
      }
    }
    const created: GalleryAlbum = { ...payload, id: newId() };
    store.albums.unshift(created);
    saveDemoStore(store);
    return created;
  }
  if (input.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('gallery_albums')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as GalleryAlbum;
  }
  const { id: _unused, ...insertBody } = payload;
  const { data, error } = await supabase
    .from('gallery_albums')
    .insert(insertBody)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as GalleryAlbum;
}

export async function addGalleryPhoto(input: Omit<GalleryPhoto, 'id'>): Promise<GalleryPhoto> {
  if (!supabase) {
    const store = loadDemoStore();
    const created: GalleryPhoto = { ...input, id: newId() };
    store.photos.push(created);
    saveDemoStore(store);
    return created;
  }
  const { data, error } = await supabase.from('gallery_photos').insert(input).select('*').single();
  if (error) throw new Error(error.message);
  return data as GalleryPhoto;
}

export async function deleteGalleryPhoto(photo: GalleryPhoto): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.photos = store.photos.filter((p) => p.id !== photo.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('gallery_photos').delete().eq('id', photo.id);
  if (error) throw new Error(error.message);
  await removeStorageObject('public-media', photo.storage_path);
}

export async function deleteGalleryAlbum(album: GalleryAlbum, albumPhotos: GalleryPhoto[]): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.albums = store.albums.filter((a) => a.id !== album.id);
    store.photos = store.photos.filter((p) => p.album_id !== album.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('gallery_albums').delete().eq('id', album.id);
  if (error) throw new Error(error.message);
  await Promise.all([
    removeStorageObject('public-media', album.cover_storage_path),
    ...albumPhotos.map((p) => removeStorageObject('public-media', p.storage_path)),
  ]);
}

// ---------------------------------------------------------------------------
// Archives (Privat mengikuti access_level)
// ---------------------------------------------------------------------------
export async function fetchArchives(
  currentAdmin: Pick<AdminUser, 'role_code' | 'is_active'> | null,
): Promise<ArchiveRecord[]> {
  if (!supabase) {
    return loadDemoStore()
      .archives.filter((a) => canAccessArchive(currentAdmin, a.access_level))
      .sort((a, b) => b.archived_at.localeCompare(a.archived_at));
  }
  const { data, error } = await supabase
    .from('archives')
    .select('*')
    .order('archived_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ArchiveRecord[];
}

export async function createArchiveRecord(
  input: Omit<ArchiveRecord, 'id'>,
): Promise<ArchiveRecord> {
  if (!supabase) {
    const store = loadDemoStore();
    const created: ArchiveRecord = { ...input, id: newId() };
    store.archives.unshift(created);
    saveDemoStore(store);
    return created;
  }
  const { data, error } = await supabase.from('archives').insert(input).select('*').single();
  if (error) throw new Error(error.message);
  return data as ArchiveRecord;
}

export async function deleteArchiveRecord(record: ArchiveRecord): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    store.archives = store.archives.filter((a) => a.id !== record.id);
    saveDemoStore(store);
    return;
  }
  const { error } = await supabase.from('archives').delete().eq('id', record.id);
  if (error) throw new Error(error.message);
  await removeStorageObject('archives', record.storage_path);
}

export async function downloadArchiveFile(record: ArchiveRecord): Promise<string | null> {
  return createArchiveSignedUrl(record.storage_path);
}

// ---------------------------------------------------------------------------
// Admin Users Management (Super Admin only)
// ---------------------------------------------------------------------------
export async function fetchAdminUsers(): Promise<AdminUser[]> {
  if (!supabase) return loadDemoStore().admins;
  const { data, error } = await supabase
    .from('admin_users')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminUser[];
}

export async function updateAdminUser(
  userId: string,
  patch: Partial<Pick<AdminUser, 'role_code' | 'is_active' | 'full_name' | 'mfa_required'>>,
): Promise<AdminUser> {
  if (!supabase) {
    const store = loadDemoStore();
    const target = store.admins.find((a) => a.user_id === userId);
    if (!target) throw new Error('Admin tidak ditemukan.');
    const activeSuperCount = store.admins.filter(
      (a) => a.role_code === 'super_admin' && a.is_active,
    ).length;
    const losingSuper =
      target.role_code === 'super_admin' &&
      target.is_active &&
      ((patch.role_code && patch.role_code !== 'super_admin') || patch.is_active === false);
    if (losingSuper && activeSuperCount <= 1) {
      throw new Error('Tidak dapat menonaktifkan atau menurunkan peran Super Admin aktif terakhir.');
    }
    Object.assign(target, patch, { updated_at: new Date().toISOString() });
    saveDemoStore(store);
    return target;
  }

  const { data, error } = await supabase
    .from('admin_users')
    .update(patch)
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as AdminUser;
}

export async function inviteNewAdmin(params: {
  email: string;
  full_name: string;
  role_code: RoleCode;
  activate_immediately: boolean;
}): Promise<void> {
  if (!supabase) {
    const store = loadDemoStore();
    const email = params.email.trim().toLowerCase();
    if (store.admins.some((a) => a.email === email)) {
      throw new Error('Email admin sudah terdaftar.');
    }
    const now = new Date().toISOString();
    store.admins.push({
      user_id: newId(),
      email,
      full_name: params.full_name.trim(),
      role_code: params.role_code,
      is_active: params.activate_immediately,
      mfa_required: params.role_code === 'super_admin',
      invited_by: null,
      created_at: now,
      updated_at: now,
    });
    saveDemoStore(store);
    return;
  }

  const { data, error } = await supabase.functions.invoke('invite-admin', {
    body: params,
  });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
}

// ---------------------------------------------------------------------------
// Dashboard Real Counts
// ---------------------------------------------------------------------------
export async function fetchDashboardCounts(
  currentAdmin: Pick<AdminUser, 'role_code' | 'is_active'> | null,
): Promise<DashboardCounts> {
  if (!supabase) {
    const store = loadDemoStore();
    return {
      officers: store.officers.filter((o) => o.is_active).length,
      articlesPublished: store.articles.filter((a) => a.status === 'published').length,
      articlesDraft: store.articles.filter((a) => a.status === 'draft').length,
      programs: store.programs.length,
      agendasUpcoming: store.agendas.filter((a) => a.status === 'upcoming').length,
      albums: store.albums.length,
      archives: store.archives.filter((a) => canAccessArchive(currentAdmin, a.access_level)).length,
      adminsActive: store.admins.filter((a) => a.is_active).length,
    };
  }

  const [officers, pubArt, draftArt, programs, agendas, albums, archives, admins] =
    await Promise.all([
      supabase.from('officers').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('articles').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('articles').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
      supabase.from('work_programs').select('id', { count: 'exact', head: true }),
      supabase.from('agendas').select('id', { count: 'exact', head: true }).eq('status', 'upcoming'),
      supabase.from('gallery_albums').select('id', { count: 'exact', head: true }),
      supabase.from('archives').select('id', { count: 'exact', head: true }),
      supabase.from('admin_users').select('user_id', { count: 'exact', head: true }).eq('is_active', true),
    ]);

  return {
    officers: officers.count ?? 0,
    articlesPublished: pubArt.count ?? 0,
    articlesDraft: draftArt.count ?? 0,
    programs: programs.count ?? 0,
    agendasUpcoming: agendas.count ?? 0,
    albums: albums.count ?? 0,
    archives: archives.count ?? 0,
    adminsActive: admins.count ?? 0,
  };
}

export function isRunningInDemoMode(): boolean {
  return !isSupabaseConfigured;
}
