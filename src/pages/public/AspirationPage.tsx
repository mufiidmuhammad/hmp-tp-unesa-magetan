import { useEffect, useState } from 'react';
import { ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { fetchSiteSettings } from '../../lib/dataService';
import { sanitizeUrl } from '../../lib/sanitize';
import type { SiteSettingsMap } from '../../types/database';

/**
 * Kanal Aspirasi & Aduan berbasis Google Forms.
 * Aturan arsitektur:
 * - Tidak ada tabel aspirasi di Supabase; seluruh respons disimpan di Google Forms/Sheets.
 * - URL Google Forms diatur oleh Super Admin (tidak pernah dikarang).
 * - URL Google Sheets bersifat privat dan tidak pernah ditampilkan di halaman publik.
 * - UI dilarang menjanjikan anonimitas selama `aspirasi.collects_identity` bernilai true.
 */
export function AspirationPage() {
  const [settings, setSettings] = useState<SiteSettingsMap | null>(null);

  useEffect(() => {
    fetchSiteSettings(null).then(setSettings);
  }, []);

  const formUrl = sanitizeUrl(settings?.['aspirasi.form_url']);
  const collectsIdentity = settings?.['aspirasi.collects_identity'] ?? true;
  const identityNotice =
    settings?.['aspirasi.identity_notice'] ||
    'Formulir aspirasi mengumpulkan identitas mahasiswa untuk verifikasi dan tindak lanjut resmi HMP.';

  return (
    <div className="w-full px-[2cm] py-10 space-y-6">
      <header className="glass-panel rounded-3xl p-8 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#9E1B45] dark:text-[#64C9D8]">
          Layanan Mahasiswa — Divisi Advokesma
        </div>
        <h1 className="font-display text-3xl font-bold">Aspirasi & Aduan Mahasiswa</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          Sampaikan masukan, saran perbaikan fasilitas, maupun kendala akademik di lingkungan Prodi
          Teknologi Pendidikan UNESA Kampus 5 Magetan melalui formulir resmi HMP.
        </p>
      </header>

      {/* Pemberitahuan transparansi identitas wajib tampil saat collects_identity = true */}
      {collectsIdentity ? (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-l-[#9E1B45] flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#9E1B45] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-display font-bold">Pemberitahuan Pengumpulan Identitas</div>
            <p className="text-[var(--text-secondary)] leading-relaxed">{identityNotice}</p>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-l-[#64C9D8] flex items-start gap-3">
          <Info className="w-5 h-5 text-[#64C9D8] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-display font-bold">Kebijakan Privasi Formulir</div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Pengisian identitas pada formulir ini bersifat opsional sesuai konfigurasi Google Forms
              yang sedang berlaku. Data respons dikelola secara terbatas oleh Divisi Advokesma dan Super Admin.
            </p>
          </div>
        </div>
      )}

      <section className="glass-panel rounded-3xl p-8 space-y-5">
        {formUrl ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">Formulir Resmi Google Forms</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Seluruh respons langsung masuk ke Google Sheets privat milik HMP Teknologi Pendidikan.
                </p>
              </div>
              <a
                href={formUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                Buka Formulir di Tab Baru <ExternalLink className="w-4 h-4" />
              </a>
            </div>
            <div className="rounded-2xl overflow-hidden border border-[var(--border-glass)] bg-white/80">
              <iframe
                src={formUrl}
                title="Formulir Aspirasi HMP Teknologi Pendidikan"
                className="w-full h-[640px]"
                loading="lazy"
              />
            </div>
          </>
        ) : (
          <div className="text-center py-8 space-y-2">
            <h2 className="font-display text-lg font-bold">Tautan Formulir Belum Dikonfigurasi</h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
              Super Admin belum mengatur tautan Google Forms resmi di HMP Management Center. Silakan
              hubungi pengurus Divisi Advokesma atau periksa kembali secara berkala.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
