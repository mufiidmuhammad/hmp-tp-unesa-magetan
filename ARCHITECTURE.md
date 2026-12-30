# Arsitektur Sistem — Website HMP Teknologi Pendidikan

## Dua Sistem Terpisah dalam Satu Aplikasi
1. **Public Website (`/`)**: Beranda, Profil, Fungsionaris, Program Kerja, Agenda, Berita & Detail Berita, Galeri, dan Aspirasi.
2. **HMP Management Center (`/admin`)**: Dashboard statistik nyata, Fungsionaris, Berita (Rich Text + DOMPurify + iframe sandbox), Program Kerja, Agenda, Galeri, Arsip Privat, Profil & Pengaturan Aspirasi, serta Manajemen Admin (`invite-admin`).

## Skema Database (15 Tabel)
1. `roles` — 5 peran tetap (`super_admin`, `admin_sekretaris`, `admin_media`, `admin_program`, `admin_aspirasi`).
2. `permissions` — Daftar izin granular.
3. `roles_permissions` — Sumber kebenaran tunggal untuk RLS PostgreSQL dan UI React.
4. `admin_users` — Pemetaan `auth.users` ke peran, status `is_active` (default `false`), dan `mfa_required`.
5. `periods` — Periode kepengurusan (`ON DELETE RESTRICT` agar pergantian periode tidak menghapus arsip).
6. `organization_profile` — Profil tunggal (`id = 1`) HMP TP UNESA Kampus 5 Magetan.
7. `divisions` — Divisi organisasi.
8. `officers` — Fungsionaris per periode dan divisi.
9. `articles` — Berita & artikel dengan HTML ter-sanitasi.
10. `work_programs` — Program kerja (terpisah dari agenda).
11. `agendas` — Agenda & kegiatan (terpisah dari program kerja, relasi opsional `work_program_id`).
12. `gallery_albums` — Album dokumentasi.
13. `gallery_photos` — Foto dalam album.
14. `archives` — Arsip dokumen privat dengan `access_level` (`internal`, `secretary_and_super`, `super_admin_only`).
15. `site_settings` — Pengaturan publik & privat (`is_public = false` untuk `aspirasi.sheets_url`).

## Alur Aspirasi (Google Forms + Google Sheets)
- Tidak ada tabel aspirasi di Supabase.
- Publik mengisi Google Forms yang tautannya diatur Super Admin di `site_settings` (`aspirasi.form_url`).
- Halaman publik memeriksa `aspirasi.collects_identity` agar tidak pernah menjanjikan anonimitas bila formulir masih mengumpulkan identitas.
- Tautan Google Sheets (`aspirasi.sheets_url`) disimpan dengan `is_public = false` dan hanya dapat dibaca oleh `super_admin` serta `admin_aspirasi`.
