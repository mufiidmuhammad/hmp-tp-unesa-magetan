import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { fetchAdminUsers, inviteNewAdmin, updateAdminUser } from '../../lib/dataService';
import { ROLE_LABELS } from '../../lib/rbac';
import type { AdminUser, RoleCode } from '../../types/database';

const ALL_ROLES: RoleCode[] = [
  'super_admin',
  'admin_sekretaris',
  'admin_media',
  'admin_program',
  'admin_aspirasi',
];

export function AdminUsersPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [roleCode, setRoleCode] = useState<RoleCode>('admin_media');
  const [activateImmediately, setActivateImmediately] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = async () => {
    setAdmins(await fetchAdminUsers());
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await inviteNewAdmin({
        email,
        full_name: fullName,
        role_code: roleCode,
        activate_immediately: activateImmediately,
      });
      setEmail('');
      setFullName('');
      setActivateImmediately(false);
      await loadAll();
      setFeedback('Undangan admin berhasil diproses melalui Edge Function invite-admin.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengundang admin.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (userId: string, patch: Partial<Pick<AdminUser, 'role_code' | 'is_active'>>) => {
    setBusy(true);
    setFeedback(null);
    try {
      await updateAdminUser(userId, patch);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Perubahan ditolak oleh aturan keamanan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Manajemen Admin (Super Admin)</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Akun baru otomatis nonaktif kecuali diaktifkan secara eksplisit. Super Admin aktif terakhir dilindungi di tingkat database.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#9E1B45]/12 border border-[#9E1B45]/35 px-4 py-3 text-xs">
          {feedback}
        </div>
      )}

      <form onSubmit={handleInvite} className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
        <h2 className="font-display font-bold text-base inline-flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#9E1B45] dark:text-[#64C9D8]" /> Undang Admin Baru
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-semibold">Nama Lengkap</span>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-glass" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold">Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-glass" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold">Peran</span>
            <select
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value as RoleCode)}
              className="input-glass"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={activateImmediately}
              onChange={(e) => setActivateImmediately(e.target.checked)}
            />
            Aktifkan akun langsung setelah diundang (bawaan: nonaktif)
          </label>
          <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl font-semibold">
            {busy ? 'Mengirim...' : 'Kirim Undangan'}
          </button>
        </div>
      </form>

      <div className="glass-panel rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[var(--border-glass)] text-xs text-[var(--text-secondary)]">
            <tr>
              <th className="p-4">Pengurus</th>
              <th className="p-4">Peran</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {admins.map((u) => (
              <tr key={u.user_id}>
                <td className="p-4">
                  <div className="font-semibold flex items-center gap-1.5">
                    {u.full_name}
                    {u.mfa_required && <ShieldCheck className="w-3.5 h-3.5 text-[#64C9D8]" />}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">{u.email}</div>
                </td>
                <td className="p-4">
                  <select
                    disabled={busy}
                    value={u.role_code}
                    onChange={(e) => void handleUpdate(u.user_id, { role_code: e.target.value as RoleCode })}
                    className="input-glass text-xs py-1.5 w-44"
                    aria-label={`Ubah peran ${u.full_name}`}
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </td>
                <td className="p-4 text-xs">
                  <span className={`px-2.5 py-0.5 rounded-full font-medium ${u.is_active ? 'bg-[#64C9D8]/20' : 'bg-black/10 dark:bg-white/10'}`}>
                    {u.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleUpdate(u.user_id, { is_active: !u.is_active })}
                    className="btn-glass px-3 py-1.5 rounded-xl text-xs font-semibold"
                  >
                    {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
