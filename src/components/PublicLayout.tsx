import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, Moon, Shield, Sun, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useLenis } from '../hooks/useLenis';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/profil', label: 'Profil' },
  { to: '/fungsionaris', label: 'Fungsionaris' },
  { to: '/program', label: 'Program Kerja' },
  { to: '/agenda', label: 'Agenda' },
  { to: '/berita', label: 'Berita' },
  { to: '/galeri', label: 'Galeri' },
  { to: '/aspirasi', label: 'Aspirasi' },
];

export function PublicLayout() {
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  useLenis(true);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 glass-nav">
        <div className="w-full px-[1cm] h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9E1B45] to-[#7B1436] text-[#F1E9E8] font-display font-bold text-sm flex items-center justify-center shadow-md">
              TP
            </div>
            <div className="leading-tight">
              <div className="font-display font-bold text-sm sm:text-base tracking-tight">
                HMP Teknologi Pendidikan
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                UNESA Kampus 5 Magetan
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Navigasi Utama">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#9E1B45] text-[#F1E9E8] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              className="btn-glass p-2 rounded-xl"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#64C9D8]" /> : <Moon className="w-4 h-4 text-[#9E1B45]" />}
            </button>
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 btn-glass px-3 py-1.5 rounded-xl text-xs font-semibold"
            >
              <Shield className="w-3.5 h-3.5 text-[#9E1B45] dark:text-[#64C9D8]" />
              Management Center
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Buka menu navigasi"
              className="lg:hidden btn-glass p-2 rounded-xl"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[var(--border-glass)] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-xl text-sm font-medium ${
                    isActive
                      ? 'bg-[#9E1B45] text-[#F1E9E8]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-[#9E1B45] dark:text-[#64C9D8]"
            >
              <Shield className="w-4 h-4" />
              HMP Management Center
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 border-t border-[var(--border-glass)] glass-nav">
        <div className="w-full px-[1cm] py-10 grid gap-8 md:grid-cols-3 text-sm">
          <div className="space-y-2">
            <div className="font-display font-bold text-base">
              HMP Teknologi Pendidikan
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Himpunan Mahasiswa Program Studi Teknologi Pendidikan, Universitas Negeri Surabaya
              Kampus 5 Magetan.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-display font-semibold">Navigasi Cepat</div>
            <div className="grid grid-cols-2 gap-1.5 text-[var(--text-secondary)]">
              {NAV_ITEMS.map((item) => (
                <Link key={item.to} to={item.to} className="hover:text-[#9E1B45] dark:hover:text-[#64C9D8]">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-display font-semibold">Lokasi & Layanan</div>
            <p className="text-[var(--text-secondary)]">
              UNESA Kampus 5 Magetan, Jl. Raya Maospati–Barat, Kabupaten Magetan, Jawa Timur.
            </p>
            <p className="text-xs text-[var(--text-secondary)] pt-2">
              © {new Date().getFullYear()} HMP Teknologi Pendidikan UNESA Kampus 5 Magetan.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
