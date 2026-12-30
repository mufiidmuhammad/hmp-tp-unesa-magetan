# Panduan Setup Supabase & Deploy (HMP TP UNESA Kampus 5 Magetan)

## 1. Jalankan Migrasi Database & RLS
1. Buat project baru di Supabase Dashboard (region rekomendasi: Singapore).
2. Buka **SQL Editor** → jalankan seluruh isi `supabase/migrations/20261229000000_hmp_schema_rbac_rls.sql`.
3. Jalankan `supabase/tests/security_test.sql` di SQL Editor. Pastikan hasil ringkasan menunjukkan **`total_gagal = 0`** (skrip otomatis melakukan `ROLLBACK` sehingga tidak meninggalkan data uji).

## 2. Bootstrap Super Admin Pertama
1. Buka **Authentication → Users → Add user** dan buat akun email pertama (misalnya email resmi Ketua/Super Admin).
2. Di **SQL Editor**, jalankan:
   ```sql
   SELECT public.bootstrap_super_admin('email-superadmin@unesa.ac.id');
   ```
3. Fungsi ini hanya berjalan satu kali ketika belum ada Super Admin aktif dan tidak dapat dipanggil dari klien.

## 3. Hardening Autentikasi Supabase
1. **Authentication → Sign In / Providers → Email**: Matikan **Allow new users to sign up** agar tidak ada pendaftaran publik.
2. **Authentication → Multi-Factor Auth (MFA)**: Aktifkan **TOTP (App Authenticator)** dan wajibkan bagi akun Super Admin.
3. **Authentication → URL Configuration**: Isi **Site URL** dengan domain Vercel produksi, serta tambahkan Redirect URLs (`https://domain-anda.vercel.app/**` dan `http://localhost:5173/**`).

## 4. Deploy Edge Function `invite-admin`
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy invite-admin
```

## 5. Konfigurasi Aspirasi & Logo
1. Masuk ke `/admin` menggunakan akun Super Admin.
2. Buka **Profil & Aspirasi** untuk mengisi:
   - **URL Google Forms** resmi (gunakan URL embed `.../viewform?embedded=true`).
   - **URL Google Sheets** respons (privat; hanya terlihat oleh Super Admin dan Admin Aspirasi).
   - Flag **`aspirasi.collects_identity`**: biarkan aktif selama Google Forms masih mengumpulkan identitas mahasiswa.
   - Mode tampilan NIM publik (`masked`, `full`, atau `hidden`).
3. Deploy ke Vercel dengan mengisi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di Environment Variables. File `vercel.json` otomatis menerapkan header keamanan dan SPA rewrite.
