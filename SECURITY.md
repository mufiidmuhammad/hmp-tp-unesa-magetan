# Ringkasan Kontrol Keamanan (Security Hardening)

Dokumen ini memetakan seluruh temuan audit keamanan ke implementasi aktual di repositori:

| Risiko | Kontrol yang Diterapkan | Lokasi Implementasi |
|---|---|---|
| Stored XSS pada `articles.content_html` | Sanitasi ketat DOMPurify saat simpan dan render publik; pratinjau admin diisolasi dalam `<iframe sandbox="" srcDoc={...}>` dengan CSP `default-src 'none'`. | `src/lib/sanitize.ts`, `src/pages/admin/ArticlesAdminPage.tsx`, `src/pages/public/ArticleDetailPage.tsx` |
| Kerentanan `react-router-dom` 6.x | Menggunakan `react-router-dom@7.18.8`. | `package.json` |
| `ProtectedRoute` gagal-terbuka pada sub-rute | Setiap sub-rute `/admin/*` dibungkus `ProtectedRoute` fail-closed dengan `requiredPermission` eksplisit dan verifikasi `is_active = true`. | `src/components/ProtectedRoute.tsx`, `src/App.tsx` |
| Enumerasi bucket `public-media` | Tidak ada policy `SELECT` untuk `anon` pada `storage.objects` bucket `public-media`; seluruh berkas unggahan memakai nama acak UUID. | `supabase/migrations/20261229000000_hmp_schema_rbac_rls.sql`, `src/lib/supabase.ts` |
| Balapan (race condition) Super Admin terakhir | Trigger `protect_last_super_admin` mengunci baris `super_admin` aktif dengan `SELECT ... FOR UPDATE` sebelum menghitung sisa. | `supabase/migrations/20261229000000_hmp_schema_rbac_rls.sql` |
| Eskalasi peran mandiri & metadata JWT | Peran hanya dibaca dari `public.admin_users`; akun baru default `is_active = false`; trigger menolak perubahan `role_code`/`is_active` oleh non-Super Admin. | `supabase/migrations/20261229000000_hmp_schema_rbac_rls.sql`, `src/contexts/AuthContext.tsx` |
| Hardening arsip `super_admin_only` | RLS tabel `archives` dan bucket privat `archives` memblokir baca/ubah/hapus oleh `admin_sekretaris` pada dokumen `super_admin_only`. | `supabase/migrations/20261229000000_hmp_schema_rbac_rls.sql`, `supabase/tests/security_test.sql` |
| Skema URL berbahaya (`javascript:`, `data:`) | Validasi `public.is_safe_url()` & `validate_social_links()` di PostgreSQL plus `sanitizeUrl()` di frontend. | `supabase/migrations/20261229000000_hmp_schema_rbac_rls.sql`, `src/lib/sanitize.ts` |
| Deadlock `onAuthStateChange` | Callback `onAuthStateChange` hanya memperbarui `sessionUserId` secara sinkron; kueri `admin_users` berjalan di `useEffect` terpisah. | `src/contexts/AuthContext.tsx` |
| Header keamanan HTTP | CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, dan `Referrer-Policy` aktif di `vercel.json`. | `vercel.json` |
