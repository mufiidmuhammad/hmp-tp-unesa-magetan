import { describe, expect, it } from 'vitest';
import { allowedArchiveLevelsForWrite, canAccessArchive, hasPermission } from '../rbac';

describe('RBAC Matrix & Fail-Closed Guard', () => {
  it('menolak semua izin jika akun null atau is_active = false', () => {
    expect(hasPermission(null, 'articles.manage')).toBe(false);
    expect(hasPermission({ role_code: 'super_admin', is_active: false }, 'admins.manage')).toBe(false);
  });

  it('memberikan izin penuh kepada super_admin aktif', () => {
    const sa = { role_code: 'super_admin' as const, is_active: true };
    expect(hasPermission(sa, 'admins.manage')).toBe(true);
    expect(hasPermission(sa, 'aspirations.configure')).toBe(true);
    expect(canAccessArchive(sa, 'super_admin_only')).toBe(true);
  });

  it('memisahkan izin admin_sekretaris dari arsip super_admin_only', () => {
    const sekre = { role_code: 'admin_sekretaris' as const, is_active: true };
    expect(hasPermission(sekre, 'officers.manage')).toBe(true);
    expect(canAccessArchive(sekre, 'secretary_and_super')).toBe(true);
    expect(canAccessArchive(sekre, 'super_admin_only')).toBe(false);
    expect(allowedArchiveLevelsForWrite(sekre)).toEqual(['internal', 'secretary_and_super']);
  });

  it('membatasi admin_aspirasi hanya pada sheet privat & arsip internal', () => {
    const asp = { role_code: 'admin_aspirasi' as const, is_active: true };
    expect(hasPermission(asp, 'aspirations.view_private_sheet')).toBe(true);
    expect(hasPermission(asp, 'aspirations.configure')).toBe(false);
    expect(hasPermission(asp, 'officers.manage')).toBe(false);
    expect(hasPermission(asp, 'articles.manage')).toBe(false);
  });

  it('memisahkan admin_media dan admin_program secara tegas', () => {
    const media = { role_code: 'admin_media' as const, is_active: true };
    const prog = { role_code: 'admin_program' as const, is_active: true };
    expect(hasPermission(media, 'articles.manage')).toBe(true);
    expect(hasPermission(media, 'programs.manage')).toBe(false);
    expect(hasPermission(prog, 'programs.manage')).toBe(true);
    expect(hasPermission(prog, 'agendas.manage')).toBe(true);
    expect(hasPermission(prog, 'articles.manage')).toBe(false);
  });
});
