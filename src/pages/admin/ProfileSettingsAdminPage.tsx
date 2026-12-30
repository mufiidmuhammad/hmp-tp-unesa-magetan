import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Lock, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  createPeriod,
  fetchOrganizationProfile,
  fetchPeriods,
  fetchSiteSettings,
  saveOrganizationProfile,
  setActivePeriod,
  upsertSiteSetting,
} from '../../lib/dataService';
import { hasPermission } from '../../lib/rbac';
import { sanitizeUrl } from '../../lib/sanitize';
import type { NimDisplayMode, OrganizationProfile, Period, SiteSettingsMap } from '../../types/database';

export function ProfileSettingsAdminPage() {
  const { admin } = useAuth();
  const [profile, setProfile] = useState<OrganizationProfile | null>(null);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [settings, setSettings] = useState<SiteSettingsMap | null>(null);
  const [newPeriodName, setNewPeriodName] = useState('');
  const [newCabinetName, setNewCabinetName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canManageProfile = hasPermission(admin, 'profile.manage');
  const canManagePeriods = hasPermission(admin, 'periods.manage');
  const canConfigureAspirations = hasPermission(admin, 'aspirations.configure');
  const canViewPrivateSheet = hasPermission(admin, 'aspirations.view_private_sheet');
  const canManageSettings = hasPermission(admin, 'site_settings.manage');

  const loadAll = async () => {
    const [prof, pers, setts] = await Promise.all([
      fetchOrganizationProfile(),
      fetchPeriods(),
      fetchSiteSettings(admin),
    ]);
    setProfile(prof);
    setPeriods(pers);
    setSettings(setts);
  };

  useEffect(() => {
    void loadAll();
  }, [admin]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    setNotice(null);
    try {
      await saveOrganizationProfile({
        name: profile.name,
        tagline: profile.tagline,
        vision: profile.vision,
        history: profile.history,
        address: profile.address,
        email: profile.email,
        phone: profile.phone,
      });
      setNotice('Profil organisasi berhasil disimpan.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setBusy(true);
    setNotice(null);
    try {
      if (canConfigureAspirations) {
        await upsertSiteSetting('aspirasi.form_url', settings['aspirasi.form_url'], true);
        await upsertSiteSetting('aspirasi.collects_identity', settings['aspirasi.collects_identity'], true);
        await upsertSiteSetting('aspirasi.identity_notice', settings['aspirasi.identity_notice'], true);
        await upsertSiteSetting('aspirasi.sheets_url', settings['aspirasi.sheets_url'] ?? '', false);
      }
      if (canManageSettings) {
        await upsertSiteSetting('officers.nim_display_mode', settings['officers.nim_display_mode'], true);
      }
      setNotice('Pengaturan aspirasi dan privasi berhasil disimpan.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPeriod = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPeriodName.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const year = new Date().getFullYear();
      await createPeriod({
        name: newPeriodName.trim(),
        cabinet_name: newCabinetName.trim(),
        start_date: `${year}-01-01`,
        end_date: `${year}-12-31`,
        is_active: false,
        description: '',
      });
      setNewPeriodName('');
      setNewCabinetName('');
      await loadAll();
      setNotice('Periode baru ditambahkan tanpa menghapus arsip periode sebelumnya.');
    } finally {
      setBusy(false);
    }
  };

  const sheetsUrl = sanitizeUrl(settings?.['aspirasi.sheets_url']);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Profil, Periode & Integrasi Aspirasi</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Seluruh pengaturan mengikuti izin peran Anda. URL Google Sheets aspirasi bersifat privat.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#64C9D8]/15 border border-[#64C9D8]/35 px-4 py-3 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#64C9D8] shrink-0" />
          {notice}
        </div>
      )}

      {/* Akses Cepat Google Sheets Privat untuk Admin Aspirasi & Super Admin */}
      {canViewPrivateSheet && (
        <section className="glass-panel rounded-2xl p-6 space-y-3 border-l-4 border-l-[#9E1B45]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E1B45] dark:text-[#64C9D8]">
                <Lock className="w-3.5 h-3.5" /> Akses Privat Aspirasi
              </div>
              <h2 className="font-display font-bold text-lg">Google Sheets Respons Aspirasi</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tautan ini tidak pernah diekspos ke publik dan hanya dapat dilihat oleh Super Admin serta Admin Aspirasi.
              </p>
            </div>
            {sheetsUrl ? (
              <a
                href={sheetsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                Buka Google Sheets <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <span className="text-xs text-[var(--text-secondary)]">
                URL Google Sheets belum diisi oleh Super Admin.
              </span>
            )}
          </div>
        </section>
      )}

      {/* Pengaturan Google Forms & Privasi NIM (Super Admin) */}
      {(canConfigureAspirations || canManageSettings) && settings && (
        <form onSubmit={handleSaveSettings} className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
          <h2 className="font-display font-bold text-lg">Konfigurasi Google Forms & Privasi</h2>
          {canConfigureAspirations && (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-semibold">URL Google Forms Aspirasi (Publik)</span>
                <input
                  type="url"
                  value={settings['aspirasi.form_url']}
                  onChange={(e) => setSettings({ ...settings, 'aspirasi.form_url': e.target.value })}
                  placeholder="https://docs.google.com/forms/d/e/.../viewform?embedded=true"
                  className="input-glass"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold">URL Google Sheets Respons (Privat — hanya Super Admin & Admin Aspirasi)</span>
                <input
                  type="url"
                  value={settings['aspirasi.sheets_url'] ?? ''}
                  onChange={(e) => setSettings({ ...settings, 'aspirasi.sheets_url': e.target.value })}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="input-glass"
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settings['aspirasi.collects_identity']}
                  onChange={(e) =>
                    setSettings({ ...settings, 'aspirasi.collects_identity': e.target.checked })
                  }
                />
                Formulir mengumpulkan identitas (<code>aspirasi.collects_identity</code>) — jika aktif, UI wajib menampilkan pemberitahuan dan dilarang menjanjikan anonimitas.
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold">Pesan Transparansi Identitas</span>
                <textarea
                  rows={2}
                  value={settings['aspirasi.identity_notice']}
                  onChange={(e) => setSettings({ ...settings, 'aspirasi.identity_notice': e.target.value })}
                  className="input-glass"
                />
              </label>
            </>
          )}

          {canManageSettings && (
            <label className="block space-y-1 max-w-xs">
              <span className="text-xs font-semibold">Tampilan NIM Fungsionaris di Halaman Publik</span>
              <select
                value={settings['officers.nim_display_mode']}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    'officers.nim_display_mode': e.target.value as NimDisplayMode,
                  })
                }
                className="input-glass"
              >
                <option value="masked">Disamarkan sebagian (2401•••••01)</option>
                <option value="full">Tampil penuh</option>
                <option value="hidden">Disembunyikan dari publik</option>
              </select>
            </label>
          )}

          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl font-semibold">
              Simpan Pengaturan
            </button>
          </div>
        </form>
      )}

      {/* Profil Organisasi */}
      {canManageProfile && profile && (
        <form onSubmit={handleSaveProfile} className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
          <h2 className="font-display font-bold text-lg">Profil Organisasi</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Nama Organisasi</span>
              <input
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Email Resmi</span>
              <input
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="input-glass"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Tagline</span>
            <input
              value={profile.tagline}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
              className="input-glass"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Visi</span>
            <textarea
              rows={2}
              value={profile.vision}
              onChange={(e) => setProfile({ ...profile, vision: e.target.value })}
              className="input-glass"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Sejarah Singkat</span>
            <textarea
              rows={3}
              value={profile.history}
              onChange={(e) => setProfile({ ...profile, history: e.target.value })}
              className="input-glass"
            />
          </label>
          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl font-semibold">
              Simpan Profil
            </button>
          </div>
        </form>
      )}

      {/* Manajemen Periode */}
      {canManagePeriods && (
        <section className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
          <div>
            <h2 className="font-display font-bold text-lg">Periode Kepengurusan</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Mengganti periode aktif tidak akan pernah menghapus arsip, fungsionaris, atau program dari periode sebelumnya.
            </p>
          </div>

          <form onSubmit={handleAddPeriod} className="grid sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Contoh: 2027/2028"
              value={newPeriodName}
              onChange={(e) => setNewPeriodName(e.target.value)}
              className="input-glass"
            />
            <input
              placeholder="Nama Kabinet"
              value={newCabinetName}
              onChange={(e) => setNewCabinetName(e.target.value)}
              className="input-glass"
            />
            <button type="submit" disabled={busy} className="btn-glass px-4 py-2 rounded-xl font-semibold inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Tambah Periode
            </button>
          </form>

          <div className="space-y-2">
            {periods.map((p) => (
              <div key={p.id} className="glass-card rounded-xl p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">
                    {p.name} {p.cabinet_name ? `— ${p.cabinet_name}` : ''}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {p.start_date} s.d. {p.end_date}
                  </div>
                </div>
                {p.is_active ? (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#9E1B45] text-[#F1E9E8]">
                    Periode Aktif
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await setActivePeriod(p.id);
                      await loadAll();
                    }}
                    className="btn-glass px-3 py-1.5 rounded-xl text-xs font-semibold"
                  >
                    Jadikan Aktif
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
