# Website Resmi & Management Center — HMP Teknologi Pendidikan (UNESA Kampus 5 Magetan)

Repositori terpadu mencakup **Public Website** dan **HMP Management Center** multi-peran dengan desain **Hybrid Liquid Glass** (mode terang/gelap), palet resmi (`#9E1B45` Carmine, `#F1E9E8` Warm White, `#25202B` Charcoal, `#A9B5C8` Silver, `#64C9D8` Soft Cyan), animasi GSAP + Motion + Lenis, serta backend Supabase (15 tabel, RBAC `roles_permissions`, RLS ketat, Storage terisolasi, dan Edge Function `invite-admin`).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

- **Mode Demo Otomatis**: Jika file `.env` belum dibuat, aplikasi otomatis berjalan dalam Mode Demo lokal menggunakan data awal di `localStorage`, lengkap dengan pemilih 5 peran admin di `/admin/login`.
- **Mode Supabase Live**: Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu ikuti langkah di `SETUP-SUPABASE.md`.

## Skrip Pengujian & Build

```bash
npm run typecheck   # Verifikasi TypeScript strict
npm run test        # Jalankan unit test Vitest (sanitasi XSS & matriks RBAC)
npm run build       # Build produksi Vite
```

## Dokumen Pendukung

- `SETUP-SUPABASE.md` — Panduan membuat project Supabase, menjalankan migrasi 15 tabel, `security_test.sql`, `bootstrap_super_admin`, MFA, dan deploy Edge Function `invite-admin`.
- `ARCHITECTURE.md` — Pemetaan arsitektur frontend, 15 tabel database, Storage, dan alur integrasi Google Forms/Sheets.
- `SECURITY.md` — Ringkasan kontrol keamanan terhadap seluruh temuan audit (XSS, RBAC, fail-closed routing, Storage, header Vercel).
