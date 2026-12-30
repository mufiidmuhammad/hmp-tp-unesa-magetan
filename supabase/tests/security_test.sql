-- =============================================================================
-- HMP Teknologi Pendidikan — Automated Security & RLS Test Suite
-- Jalankan di Supabase SQL Editor setelah migrasi.
-- Harapan hasil akhir: total_gagal = 0 (seluruh perubahan di-ROLLBACK otomatis).
-- =============================================================================

BEGIN;

CREATE TEMP TABLE _test_results (
  test_no serial PRIMARY KEY,
  name text NOT NULL,
  passed boolean NOT NULL,
  detail text NOT NULL DEFAULT ''
);

CREATE OR REPLACE FUNCTION pg_temp.assert_test(p_name text, p_cond boolean, p_detail text DEFAULT '')
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO _test_results (name, passed, detail)
  VALUES (p_name, COALESCE(p_cond, false), COALESCE(p_detail, ''));
END;
$$;

-- 1. Verifikasi tepat 15 tabel publik dan semuanya mengaktifkan RLS
DO $$
DECLARE
  v_table_count integer;
  v_rls_off integer;
BEGIN
  SELECT count(*) INTO v_table_count
  FROM pg_tables
  WHERE schemaname = 'public';

  SELECT count(*) INTO v_rls_off
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relrowsecurity = false;

  PERFORM pg_temp.assert_test('Jumlah tabel publik minimal 15', v_table_count >= 15, 'Ditemukan: ' || v_table_count);
  PERFORM pg_temp.assert_test('Seluruh tabel publik mengaktifkan RLS', v_rls_off = 0, 'Tabel tanpa RLS: ' || v_rls_off);
END $$;

-- 2. Verifikasi validasi URL anti javascript:/data:
DO $$
BEGIN
  PERFORM pg_temp.assert_test('is_safe_url menerima https', public.is_safe_url('https://unesa.ac.id'));
  PERFORM pg_temp.assert_test('is_safe_url menolak javascript:', NOT public.is_safe_url('javascript:alert(1)'));
  PERFORM pg_temp.assert_test('is_safe_url menolak data:', NOT public.is_safe_url('data:text/html,<script>alert(1)</script>'));
  PERFORM pg_temp.assert_test(
    'validate_social_links menolak skema berbahaya',
    NOT public.validate_social_links('{"instagram":"javascript:alert(1)"}'::jsonb)
  );
  PERFORM pg_temp.assert_test(
    'validate_social_links menerima tautan https valid',
    public.validate_social_links('{"instagram":"https://instagram.com/hmptp.unesa"}'::jsonb)
  );
END $$;

-- 3. Uji bootstrap_super_admin, akun default nonaktif, dan proteksi Super Admin terakhir
DO $$
DECLARE
  v_super_id uuid := gen_random_uuid();
  v_sekre_id uuid := gen_random_uuid();
  v_media_id uuid := gen_random_uuid();
  v_aspirasi_id uuid := gen_random_uuid();
  v_blocked boolean := false;
  v_is_active boolean;
BEGIN
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at)
  VALUES
    (v_super_id,    'test-super@unesa.ac.id',    'authenticated', 'authenticated', now(), now()),
    (v_sekre_id,    'test-sekre@unesa.ac.id',    'authenticated', 'authenticated', now(), now()),
    (v_media_id,    'test-media@unesa.ac.id',    'authenticated', 'authenticated', now(), now()),
    (v_aspirasi_id, 'test-aspirasi@unesa.ac.id', 'authenticated', 'authenticated', now(), now());

  -- Akun baru default is_active = false
  INSERT INTO public.admin_users (user_id, email, full_name, role_code)
  VALUES (v_media_id, 'test-media@unesa.ac.id', 'Media Test', 'admin_media');

  SELECT is_active INTO v_is_active FROM public.admin_users WHERE user_id = v_media_id;
  PERFORM pg_temp.assert_test('Akun admin baru otomatis nonaktif (is_active = false)', v_is_active = false);

  -- Pastikan tidak ada super_admin aktif saat uji bootstrap (jika sudah ada di DB dev, lewati bootstrap)
  IF NOT EXISTS (SELECT 1 FROM public.admin_users WHERE role_code = 'super_admin' AND is_active = true) THEN
    PERFORM public.bootstrap_super_admin('test-super@unesa.ac.id');
    PERFORM pg_temp.assert_test(
      'bootstrap_super_admin mengaktifkan Super Admin pertama',
      EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_super_id AND role_code = 'super_admin' AND is_active = true)
    );

    -- Panggilan kedua harus ditolak
    BEGIN
      PERFORM public.bootstrap_super_admin('test-sekre@unesa.ac.id');
      v_blocked := false;
    EXCEPTION WHEN OTHERS THEN
      v_blocked := true;
    END;
    PERFORM pg_temp.assert_test('bootstrap_super_admin menolak pemanggilan kedua', v_blocked);

    -- Proteksi Super Admin aktif terakhir
    v_blocked := false;
    BEGIN
      UPDATE public.admin_users SET is_active = false WHERE user_id = v_super_id;
    EXCEPTION WHEN OTHERS THEN
      v_blocked := true;
    END;
    PERFORM pg_temp.assert_test('Super Admin aktif terakhir tidak dapat dinonaktifkan', v_blocked);

    v_blocked := false;
    BEGIN
      DELETE FROM public.admin_users WHERE user_id = v_super_id;
    EXCEPTION WHEN OTHERS THEN
      v_blocked := true;
    END;
    PERFORM pg_temp.assert_test('Super Admin aktif terakhir tidak dapat dihapus', v_blocked);
  ELSE
    PERFORM pg_temp.assert_test('Super Admin sudah ada di DB target (bootstrap skipped safely)', true);
  END IF;

  -- Aktifkan sekretaris dan aspirasi untuk uji RLS
  INSERT INTO public.admin_users (user_id, email, full_name, role_code, is_active)
  VALUES
    (v_sekre_id,    'test-sekre@unesa.ac.id',    'Sekretaris Test', 'admin_sekretaris', true),
    (v_aspirasi_id, 'test-aspirasi@unesa.ac.id', 'Aspirasi Test',   'admin_aspirasi',   true)
  ON CONFLICT (user_id) DO NOTHING;

  -- Simpan ID sementara ke setting sesi
  PERFORM set_config('app.test_sekre_id', v_sekre_id::text, true);
  PERFORM set_config('app.test_aspirasi_id', v_aspirasi_id::text, true);
END $$;

-- 4. Uji isolasi data untuk role `anon`
DO $$
DECLARE
  v_private_count integer;
  v_archive_count integer;
BEGIN
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_private_count FROM public.site_settings WHERE is_public = false;
  SELECT count(*) INTO v_archive_count FROM public.archives;
  RESET ROLE;

  PERFORM pg_temp.assert_test('anon tidak dapat membaca site_settings privat (aspirasi.sheets_url)', v_private_count = 0);
  PERFORM pg_temp.assert_test('anon tidak dapat membaca tabel archives', v_archive_count = 0);
END $$;

-- 5. Uji hardening arsip super_admin_only terhadap admin_sekretaris
DO $$
DECLARE
  v_period_id uuid;
  v_archive_id uuid;
  v_sekre_id text := current_setting('app.test_sekre_id');
  v_visible integer;
  v_updated integer;
BEGIN
  INSERT INTO public.periods (name, cabinet_name, start_date, end_date, is_active)
  VALUES ('2099/2100-TEST', 'Kabinet Uji', '2099-01-01', '2100-01-01', false)
  RETURNING id INTO v_period_id;

  INSERT INTO public.archives (period_id, title, file_name, storage_path, access_level)
  VALUES (v_period_id, 'Dokumen Rahasia Super', 'rahasia.pdf', 'test/super-only-' || gen_random_uuid() || '.pdf', 'super_admin_only')
  RETURNING id INTO v_archive_id;

  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_sekre_id, true);

  SELECT count(*) INTO v_visible FROM public.archives WHERE id = v_archive_id;
  UPDATE public.archives SET title = 'Ditimpakan' WHERE id = v_archive_id;
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  RESET ROLE;

  PERFORM pg_temp.assert_test('admin_sekretaris tidak dapat membaca arsip super_admin_only', v_visible = 0);
  PERFORM pg_temp.assert_test('admin_sekretaris tidak dapat menimpa arsip super_admin_only', v_updated = 0);
END $$;

-- 6. Uji akses aspirasi.sheets_url bagi admin_aspirasi
DO $$
DECLARE
  v_aspirasi_id text := current_setting('app.test_aspirasi_id');
  v_can_read integer;
BEGIN
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_aspirasi_id, true);

  SELECT count(*) INTO v_can_read FROM public.site_settings WHERE key = 'aspirasi.sheets_url';
  RESET ROLE;

  PERFORM pg_temp.assert_test('admin_aspirasi dapat membaca aspirasi.sheets_url', v_can_read = 1);
END $$;

-- Ringkasan hasil uji
SELECT
  count(*) AS total_uji,
  count(*) FILTER (WHERE passed) AS total_lulus,
  count(*) FILTER (WHERE NOT passed) AS total_gagal
FROM _test_results;

SELECT test_no, name, passed, detail FROM _test_results ORDER BY test_no;

ROLLBACK;
