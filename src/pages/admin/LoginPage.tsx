import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '../../lib/rbac';
import type { RoleCode } from '../../types/database';

const ROLES: RoleCode[] = [
  'super_admin',
  'admin_sekretaris',
  'admin_media',
  'admin_program',
  'admin_aspirasi',
];

export function LoginPage() {
  const { signInWithPassword, signInDemoRole, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInWithPassword(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = (role: RoleCode) => {
    signInDemoRole(role);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[#9E1B45] dark:hover:text-[#64C9D8]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Website Publik
        </Link>

        <div className="glass-panel rounded-3xl p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#9E1B45]/12 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8]">
              <ShieldCheck className="w-3.5 h-3.5" /> HMP Management Center
            </div>
            <h1 className="font-display text-2xl font-bold">Masuk Pengurus HMP TP</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Pendaftaran publik dinonaktifkan. Akun baru hanya dapat dibuat melalui undangan Super Admin.
            </p>
          </div>

          {!isDemoMode ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-[#9E1B45]/15 border border-[#9E1B45]/40 px-4 py-3 text-xs text-[#9E1B45] dark:text-[#F1E9E8]">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-semibold">
                  Email Pengurus
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@unesa.ac.id"
                  className="input-glass text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-semibold">
                  Kata Sandi
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-glass text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'Memverifikasi...' : 'Masuk'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#64C9D8]/15 border border-[#64C9D8]/35 p-4 text-xs leading-relaxed">
                <strong>Mode Demo Lokal Aktif:</strong> Variabel <code>VITE_SUPABASE_URL</code> belum
                diisi di <code>.env</code>. Pilih salah satu peran di bawah untuk menguji pemisahan
                hak akses (RBAC) dan seluruh modul CRUD secara langsung.
              </div>
              <div className="space-y-2">
                {ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleDemoLogin(role)}
                    className="w-full glass-card rounded-xl p-3.5 text-left flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-display font-bold text-sm">{ROLE_LABELS[role]}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {ROLE_DESCRIPTIONS[role]}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#9E1B45] dark:text-[#64C9D8] shrink-0">
                      Masuk →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
