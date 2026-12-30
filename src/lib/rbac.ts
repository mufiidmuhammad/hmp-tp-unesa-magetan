import type { AdminUser, ArchiveAccessLevel, PermissionCode, RoleCode } from '../types/database';

export const ROLE_LABELS: Record<RoleCode, string> = {
  super_admin: 'Super Admin',
  admin_sekretaris: 'Admin Sekretaris',
  admin_media: 'Admin Media',
  admin_program: 'Admin Program',
  admin_aspirasi: 'Admin Aspirasi',
};

export const ROLE_DESCRIPTIONS: Record<RoleCode, string> = {
  super_admin: 'Akses penuh ke seluruh modul, pengaturan keamanan, dan manajemen admin.',
  admin_sekretaris: 'Mengelola profil HMP, periode, divisi, fungsionaris, serta arsip internal & sekretaris.',
  admin_media: 'Mengelola berita/artikel, publikasi konten, dan galeri dokumentasi.',
  admin_program: 'Mengelola program kerja dan agenda kegiatan HMP.',
  admin_aspirasi: 'Mengakses tautan Google Sheets aspirasi privat dan memantau aspirasi.',
};

/**
 * Cerminan matriks `public.roles_permissions` di Supabase.
 * Penegakan keamanan tetap dikendalikan oleh RLS di PostgreSQL; objek ini untuk UI & fail-closed routing.
 */
export const ROLE_PERMISSIONS: Record<RoleCode, ReadonlySet<PermissionCode>> = {
  super_admin: new Set<PermissionCode>([
    'profile.manage',
    'periods.manage',
    'divisions.manage',
    'officers.manage',
    'articles.manage',
    'articles.publish',
    'programs.manage',
    'agendas.manage',
    'galleries.manage',
    'archives.read_internal',
    'archives.read_secretary',
    'archives.read_super',
    'archives.manage',
    'aspirations.configure',
    'aspirations.view_private_sheet',
    'admins.manage',
    'site_settings.manage',
  ]),
  admin_sekretaris: new Set<PermissionCode>([
    'profile.manage',
    'periods.manage',
    'divisions.manage',
    'officers.manage',
    'archives.read_internal',
    'archives.read_secretary',
    'archives.manage',
  ]),
  admin_media: new Set<PermissionCode>([
    'articles.manage',
    'articles.publish',
    'galleries.manage',
    'archives.read_internal',
  ]),
  admin_program: new Set<PermissionCode>([
    'programs.manage',
    'agendas.manage',
    'archives.read_internal',
  ]),
  admin_aspirasi: new Set<PermissionCode>([
    'aspirations.view_private_sheet',
    'archives.read_internal',
  ]),
};

export function hasPermission(
  admin: Pick<AdminUser, 'role_code' | 'is_active'> | null | undefined,
  permission: PermissionCode,
): boolean {
  if (!admin || !admin.is_active) return false;
  const perms = ROLE_PERMISSIONS[admin.role_code];
  if (!perms) return false;
  return perms.has(permission);
}

export function canAccessArchive(
  admin: Pick<AdminUser, 'role_code' | 'is_active'> | null | undefined,
  level: ArchiveAccessLevel,
): boolean {
  if (!admin || !admin.is_active) return false;
  switch (level) {
    case 'internal':
      return hasPermission(admin, 'archives.read_internal');
    case 'secretary_and_super':
      return hasPermission(admin, 'archives.read_secretary');
    case 'super_admin_only':
      return hasPermission(admin, 'archives.read_super');
    default:
      return false;
  }
}

export function allowedArchiveLevelsForWrite(
  admin: Pick<AdminUser, 'role_code' | 'is_active'> | null | undefined,
): ArchiveAccessLevel[] {
  if (!hasPermission(admin, 'archives.manage')) return [];
  const levels: ArchiveAccessLevel[] = ['internal'];
  if (hasPermission(admin, 'archives.read_secretary')) levels.push('secretary_and_super');
  if (hasPermission(admin, 'archives.read_super')) levels.push('super_admin_only');
  return levels;
}
