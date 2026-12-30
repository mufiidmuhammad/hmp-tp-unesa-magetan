export type RoleCode =
  | 'super_admin'
  | 'admin_sekretaris'
  | 'admin_media'
  | 'admin_program'
  | 'admin_aspirasi';

export type PermissionCode =
  | 'profile.manage'
  | 'periods.manage'
  | 'divisions.manage'
  | 'officers.manage'
  | 'articles.manage'
  | 'articles.publish'
  | 'programs.manage'
  | 'agendas.manage'
  | 'galleries.manage'
  | 'archives.read_internal'
  | 'archives.read_secretary'
  | 'archives.read_super'
  | 'archives.manage'
  | 'aspirations.configure'
  | 'aspirations.view_private_sheet'
  | 'admins.manage'
  | 'site_settings.manage';

export type ArchiveAccessLevel = 'internal' | 'secretary_and_super' | 'super_admin_only';
export type ArchiveCategory = 'sk' | 'surat_masuk' | 'surat_keluar' | 'lpj' | 'notulen' | 'lainnya';
export type ArticleStatus = 'draft' | 'published' | 'archived';
export type ProgramStatus = 'planned' | 'ongoing' | 'completed' | 'cancelled';
export type AgendaStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
export type NimDisplayMode = 'full' | 'masked' | 'hidden';

export interface SocialLinks {
  instagram?: string;
  linkedin?: string;
  youtube?: string;
  tiktok?: string;
  website?: string;
}

export interface AdminUser {
  user_id: string;
  email: string;
  full_name: string;
  role_code: RoleCode;
  is_active: boolean;
  mfa_required: boolean;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Period {
  id: string;
  name: string;
  cabinet_name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  description: string;
}

export interface OrganizationProfile {
  id: number;
  name: string;
  campus_name: string;
  tagline: string;
  vision: string;
  missions: string[];
  history: string;
  core_values: { title: string; description: string }[];
  address: string;
  email: string;
  phone: string;
  social_links: SocialLinks;
  logo_url: string | null;
  unesa_logo_url: string | null;
  active_period_id: string | null;
}

export interface Division {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
}

export interface Officer {
  id: string;
  period_id: string;
  division_id: string;
  full_name: string;
  nim: string;
  position: string;
  cohort_year: number | null;
  photo_url: string | null;
  photo_storage_path: string | null;
  bio: string;
  social_links: SocialLinks;
  is_core_leadership: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  cover_url: string | null;
  cover_storage_path: string | null;
  category: string;
  tags: string[];
  status: ArticleStatus;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkProgram {
  id: string;
  period_id: string;
  division_id: string;
  title: string;
  slug: string;
  summary: string;
  objectives: string;
  target_audience: string;
  status: ProgramStatus;
  progress_percent: number;
  start_date: string | null;
  end_date: string | null;
  pic_name: string;
  cover_url: string | null;
  cover_storage_path: string | null;
  is_featured: boolean;
}

export interface Agenda {
  id: string;
  period_id: string;
  work_program_id: string | null;
  title: string;
  slug: string;
  description: string;
  location: string;
  is_online: boolean;
  meeting_url: string | null;
  registration_url: string | null;
  start_at: string;
  end_at: string | null;
  status: AgendaStatus;
  poster_url: string | null;
  poster_storage_path: string | null;
}

export interface GalleryAlbum {
  id: string;
  period_id: string;
  title: string;
  slug: string;
  description: string;
  event_date: string | null;
  cover_url: string | null;
  cover_storage_path: string | null;
  is_published: boolean;
}

export interface GalleryPhoto {
  id: string;
  album_id: string;
  caption: string;
  image_url: string;
  storage_path: string;
  sort_order: number;
}

export interface ArchiveRecord {
  id: string;
  period_id: string;
  title: string;
  document_number: string;
  category: ArchiveCategory;
  description: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  access_level: ArchiveAccessLevel;
  uploaded_by: string | null;
  archived_at: string;
}

export interface SiteSettingsMap {
  'aspirasi.form_url': string;
  'aspirasi.collects_identity': boolean;
  'aspirasi.identity_notice': string;
  'aspirasi.sheets_url'?: string;
  'officers.nim_display_mode': NimDisplayMode;
}

export interface DashboardCounts {
  officers: number;
  articlesPublished: number;
  articlesDraft: number;
  programs: number;
  agendasUpcoming: number;
  albums: number;
  archives: number;
  adminsActive: number;
}
