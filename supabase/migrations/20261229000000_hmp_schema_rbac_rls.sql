-- =============================================================================
-- HMP Teknologi Pendidikan (UNESA Kampus 5 Magetan)
-- Migrasi Lengkap: 15 Tabel, RBAC (roles_permissions), RLS, Triggers, Storage
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helper Validasi URL (mencegah javascript:, data:, vbscript:)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_safe_url(url_text text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT url_text IS NULL
    OR btrim(url_text) = ''
    OR url_text ~* '^https?://[^\s<>"]+$';
$$;

CREATE OR REPLACE FUNCTION public.validate_social_links(links jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  rec record;
BEGIN
  IF links IS NULL OR links = '{}'::jsonb THEN
    RETURN true;
  END IF;
  IF jsonb_typeof(links) <> 'object' THEN
    RETURN false;
  END IF;
  FOR rec IN SELECT key, value FROM jsonb_each_text(links) LOOP
    IF NOT public.is_safe_url(rec.value) THEN
      RETURN false;
    END IF;
  END LOOP;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabel RBAC & Admin (Tabel 1 - 4)
-- -----------------------------------------------------------------------------

-- Tabel 1: roles
CREATE TABLE public.roles (
  code text PRIMARY KEY,
  display_name text NOT NULL,
  description text NOT NULL DEFAULT ''
);

-- Tabel 2: permissions
CREATE TABLE public.permissions (
  code text PRIMARY KEY,
  description text NOT NULL DEFAULT ''
);

-- Tabel 3: roles_permissions (sumber kebenaran tunggal untuk RLS dan UI)
CREATE TABLE public.roles_permissions (
  role_code text NOT NULL REFERENCES public.roles(code) ON DELETE CASCADE,
  permission_code text NOT NULL REFERENCES public.permissions(code) ON DELETE CASCADE,
  PRIMARY KEY (role_code, permission_code)
);

-- Tabel 4: admin_users (akun baru otomatis nonaktif; peran tidak diambil dari metadata JWT)
CREATE TABLE public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  role_code text NOT NULL REFERENCES public.roles(code),
  is_active boolean NOT NULL DEFAULT false,
  mfa_required boolean NOT NULL DEFAULT false,
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Tabel Konten & Organisasi (Tabel 5 - 15)
-- -----------------------------------------------------------------------------

-- Tabel 5: periods (pergantian periode tidak boleh menghapus arsip atau riwayat)
CREATE TABLE public.periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  cabinet_name text NOT NULL DEFAULT '',
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT periods_date_order CHECK (end_date >= start_date)
);

CREATE UNIQUE INDEX periods_single_active_idx
  ON public.periods (is_active)
  WHERE is_active = true;

-- Tabel 6: organization_profile (singleton id = 1)
CREATE TABLE public.organization_profile (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL DEFAULT 'HMP Teknologi Pendidikan',
  campus_name text NOT NULL DEFAULT 'Universitas Negeri Surabaya Kampus 5 Magetan',
  tagline text NOT NULL DEFAULT '',
  vision text NOT NULL DEFAULT '',
  missions jsonb NOT NULL DEFAULT '[]'::jsonb,
  history text NOT NULL DEFAULT '',
  core_values jsonb NOT NULL DEFAULT '[]'::jsonb,
  address text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (public.validate_social_links(social_links)),
  logo_url text CHECK (public.is_safe_url(logo_url)),
  unesa_logo_url text CHECK (public.is_safe_url(unesa_logo_url)),
  active_period_id uuid REFERENCES public.periods(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 7: divisions
CREATE TABLE public.divisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 8: officers (Fungsionaris)
CREATE TABLE public.officers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.periods(id) ON DELETE RESTRICT,
  division_id uuid NOT NULL REFERENCES public.divisions(id) ON DELETE RESTRICT,
  full_name text NOT NULL,
  nim text NOT NULL,
  position text NOT NULL,
  cohort_year smallint,
  photo_url text CHECK (public.is_safe_url(photo_url)),
  photo_storage_path text,
  bio text NOT NULL DEFAULT '',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (public.validate_social_links(social_links)),
  is_core_leadership boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 9: articles (Berita & Artikel; content_html wajib disanitasi DOMPurify di klien)
CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text NOT NULL DEFAULT '',
  content_html text NOT NULL DEFAULT '',
  cover_url text CHECK (public.is_safe_url(cover_url)),
  cover_storage_path text,
  category text NOT NULL DEFAULT 'Berita',
  tags text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 10: work_programs (Program Kerja — entitas terpisah dari Agenda)
CREATE TABLE public.work_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.periods(id) ON DELETE RESTRICT,
  division_id uuid NOT NULL REFERENCES public.divisions(id) ON DELETE RESTRICT,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  summary text NOT NULL DEFAULT '',
  objectives text NOT NULL DEFAULT '',
  target_audience text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'ongoing', 'completed', 'cancelled')),
  progress_percent smallint NOT NULL DEFAULT 0
    CHECK (progress_percent BETWEEN 0 AND 100),
  start_date date,
  end_date date,
  pic_name text NOT NULL DEFAULT '',
  cover_url text CHECK (public.is_safe_url(cover_url)),
  cover_storage_path text,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 11: agendas (Agenda & Kegiatan — entitas terpisah dari Program Kerja)
CREATE TABLE public.agendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.periods(id) ON DELETE RESTRICT,
  work_program_id uuid REFERENCES public.work_programs(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  is_online boolean NOT NULL DEFAULT false,
  meeting_url text CHECK (public.is_safe_url(meeting_url)),
  registration_url text CHECK (public.is_safe_url(registration_url)),
  start_at timestamptz NOT NULL,
  end_at timestamptz,
  status text NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled')),
  poster_url text CHECK (public.is_safe_url(poster_url)),
  poster_storage_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 12: gallery_albums
CREATE TABLE public.gallery_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.periods(id) ON DELETE RESTRICT,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  event_date date,
  cover_url text CHECK (public.is_safe_url(cover_url)),
  cover_storage_path text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 13: gallery_photos
CREATE TABLE public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.gallery_albums(id) ON DELETE CASCADE,
  caption text NOT NULL DEFAULT '',
  image_url text NOT NULL CHECK (public.is_safe_url(image_url)),
  storage_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 14: archives (Arsip Privat — tetap utuh saat pergantian periode)
CREATE TABLE public.archives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.periods(id) ON DELETE RESTRICT,
  title text NOT NULL,
  document_number text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'lainnya'
    CHECK (category IN ('sk', 'surat_masuk', 'surat_keluar', 'lpj', 'notulen', 'lainnya')),
  description text NOT NULL DEFAULT '',
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL DEFAULT 'application/pdf',
  file_size_bytes bigint NOT NULL DEFAULT 0 CHECK (file_size_bytes <= 20971520),
  access_level text NOT NULL DEFAULT 'internal'
    CHECK (access_level IN ('internal', 'secretary_and_super', 'super_admin_only')),
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Tabel 15: site_settings (konfigurasi publik & privat, termasuk URL Google Forms & Sheets)
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  description text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. Fungsi RBAC & Proteksi Super Admin (SECURITY DEFINER, search_path terkunci)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_admin_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role_code
  FROM public.admin_users
  WHERE user_id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(perm_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    JOIN public.roles_permissions rp ON rp.role_code = au.role_code
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_code = perm_code
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_archive_level(lvl text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE lvl
    WHEN 'internal' THEN public.has_permission('archives.read_internal')
    WHEN 'secretary_and_super' THEN public.has_permission('archives.read_secretary')
    WHEN 'super_admin_only' THEN public.has_permission('archives.read_super')
    ELSE false
  END;
$$;

-- Trigger pelindung Super Admin terakhir (tahan race condition dengan FOR UPDATE)
CREATE OR REPLACE FUNCTION public.protect_last_super_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining_count integer;
BEGIN
  IF OLD.role_code = 'super_admin' AND OLD.is_active = true THEN
    IF TG_OP = 'DELETE' OR NEW.role_code <> 'super_admin' OR NEW.is_active = false THEN
      -- Kunci seluruh baris super_admin aktif agar transaksi paralel tidak bisa sama-sama lewat
      PERFORM 1
      FROM public.admin_users
      WHERE role_code = 'super_admin' AND is_active = true
      FOR UPDATE;

      SELECT count(*) INTO remaining_count
      FROM public.admin_users
      WHERE role_code = 'super_admin'
        AND is_active = true
        AND user_id <> OLD.user_id;

      IF remaining_count < 1 THEN
        RAISE EXCEPTION 'Tidak dapat menonaktifkan, menurunkan peran, atau menghapus Super Admin aktif terakhir.';
      END IF;
    END IF;
  END IF;

  -- Mencegah eskalasi peran mandiri oleh non-Super Admin
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL THEN
    IF NOT public.has_permission('admins.manage') THEN
      IF NEW.role_code <> OLD.role_code OR NEW.is_active <> OLD.is_active THEN
        RAISE EXCEPTION 'Eskalasi peran atau aktivasi mandiri tidak diizinkan.';
      END IF;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_protect_last_super_admin
  BEFORE UPDATE OR DELETE ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_last_super_admin();

-- Trigger updated_at
CREATE TRIGGER trg_admin_users_updated_at BEFORE UPDATE ON public.admin_users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_periods_updated_at BEFORE UPDATE ON public.periods FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_org_profile_updated_at BEFORE UPDATE ON public.organization_profile FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_divisions_updated_at BEFORE UPDATE ON public.divisions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_officers_updated_at BEFORE UPDATE ON public.officers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_articles_updated_at BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_work_programs_updated_at BEFORE UPDATE ON public.work_programs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_agendas_updated_at BEFORE UPDATE ON public.agendas FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_gallery_albums_updated_at BEFORE UPDATE ON public.gallery_albums FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_archives_updated_at BEFORE UPDATE ON public.archives FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_site_settings_updated_at BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Bootstrap Super Admin pertama kali (hanya dari SQL Editor / service_role)
CREATE OR REPLACE FUNCTION public.bootstrap_super_admin(target_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid;
  v_existing_super integer;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'bootstrap_super_admin hanya boleh dijalankan dari SQL Editor atau service_role.';
  END IF;

  SELECT count(*) INTO v_existing_super
  FROM public.admin_users
  WHERE role_code = 'super_admin' AND is_active = true;

  IF v_existing_super > 0 THEN
    RAISE EXCEPTION 'Super Admin aktif sudah ada. Gunakan Manajemen Admin untuk menambah admin baru.';
  END IF;

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(btrim(target_email))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User dengan email % belum terdaftar di auth.users.', target_email;
  END IF;

  INSERT INTO public.admin_users (user_id, email, full_name, role_code, is_active, mfa_required)
  VALUES (v_user_id, lower(btrim(target_email)), 'Super Admin HMP TP', 'super_admin', true, true)
  ON CONFLICT (user_id) DO UPDATE
    SET role_code = 'super_admin',
        is_active = true,
        mfa_required = true,
        updated_at = now();

  RETURN v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_super_admin(text) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. Seed Roles, Permissions, dan Matriks roles_permissions
-- -----------------------------------------------------------------------------
INSERT INTO public.roles (code, display_name, description) VALUES
  ('super_admin',      'Super Admin',      'Akses penuh ke seluruh sistem, pengaturan, keamanan, dan manajemen admin'),
  ('admin_sekretaris', 'Admin Sekretaris', 'Mengelola profil, periode, fungsionaris, dan arsip internal/sekretaris'),
  ('admin_media',      'Admin Media',      'Mengelola berita/artikel, publikasi, dan galeri dokumentasi'),
  ('admin_program',    'Admin Program',    'Mengelola program kerja dan agenda kegiatan HMP'),
  ('admin_aspirasi',   'Admin Aspirasi',   'Mengakses tautan Google Sheets aspirasi privat dan memantau aspirasi')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.permissions (code, description) VALUES
  ('profile.manage',                'Ubah profil organisasi HMP'),
  ('periods.manage',                'Kelola periode kepengurusan'),
  ('divisions.manage',              'Kelola divisi organisasi'),
  ('officers.manage',               'CRUD data fungsionaris'),
  ('articles.manage',               'CRUD berita dan artikel'),
  ('articles.publish',              'Publikasikan berita dan artikel'),
  ('programs.manage',               'CRUD program kerja'),
  ('agendas.manage',                'CRUD agenda kegiatan'),
  ('galleries.manage',              'CRUD album dan foto galeri'),
  ('archives.read_internal',        'Baca arsip level internal'),
  ('archives.read_secretary',       'Baca arsip level secretary_and_super'),
  ('archives.read_super',           'Baca arsip level super_admin_only'),
  ('archives.manage',               'Unggah, ubah, dan hapus arsip sesuai level akses'),
  ('aspirations.configure',         'Ubah URL Google Forms, flag identitas, dan URL Sheets privat'),
  ('aspirations.view_private_sheet','Baca tautan Google Sheets aspirasi privat'),
  ('admins.manage',                 'Undang, aktifkan/nonaktifkan, dan ubah peran admin'),
  ('site_settings.manage',          'Ubah pengaturan situs umum')
ON CONFLICT (code) DO NOTHING;

-- Matriks izin
INSERT INTO public.roles_permissions (role_code, permission_code) VALUES
  -- super_admin: semua izin
  ('super_admin', 'profile.manage'),
  ('super_admin', 'periods.manage'),
  ('super_admin', 'divisions.manage'),
  ('super_admin', 'officers.manage'),
  ('super_admin', 'articles.manage'),
  ('super_admin', 'articles.publish'),
  ('super_admin', 'programs.manage'),
  ('super_admin', 'agendas.manage'),
  ('super_admin', 'galleries.manage'),
  ('super_admin', 'archives.read_internal'),
  ('super_admin', 'archives.read_secretary'),
  ('super_admin', 'archives.read_super'),
  ('super_admin', 'archives.manage'),
  ('super_admin', 'aspirations.configure'),
  ('super_admin', 'aspirations.view_private_sheet'),
  ('super_admin', 'admins.manage'),
  ('super_admin', 'site_settings.manage'),

  -- admin_sekretaris
  ('admin_sekretaris', 'profile.manage'),
  ('admin_sekretaris', 'periods.manage'),
  ('admin_sekretaris', 'divisions.manage'),
  ('admin_sekretaris', 'officers.manage'),
  ('admin_sekretaris', 'archives.read_internal'),
  ('admin_sekretaris', 'archives.read_secretary'),
  ('admin_sekretaris', 'archives.manage'),

  -- admin_media
  ('admin_media', 'articles.manage'),
  ('admin_media', 'articles.publish'),
  ('admin_media', 'galleries.manage'),
  ('admin_media', 'archives.read_internal'),

  -- admin_program
  ('admin_program', 'programs.manage'),
  ('admin_program', 'agendas.manage'),
  ('admin_program', 'archives.read_internal'),

  -- admin_aspirasi
  ('admin_aspirasi', 'aspirations.view_private_sheet'),
  ('admin_aspirasi', 'archives.read_internal')
ON CONFLICT DO NOTHING;

-- Seed pengaturan awal (URL form & sheets sengaja kosong agar diisi Super Admin, tidak dikarang)
INSERT INTO public.site_settings (key, value, is_public, description) VALUES
  ('aspirasi.form_url',         '""'::jsonb,       true,  'URL Google Forms aspirasi dan aduan (diatur Super Admin)'),
  ('aspirasi.collects_identity','true'::jsonb,     true,  'Jika true, UI wajib menampilkan pemberitahuan bahwa formulir mengumpulkan identitas dan dilarang menjanjikan anonimitas'),
  ('aspirasi.identity_notice',  '"Formulir aspirasi mengumpulkan identitas mahasiswa untuk verifikasi dan tindak lanjut resmi HMP."'::jsonb, true, 'Teks transparansi identitas aspirasi'),
  ('aspirasi.sheets_url',       '""'::jsonb,       false, 'URL privat Google Sheets hasil respons aspirasi (hanya Super Admin & Admin Aspirasi)'),
  ('officers.nim_display_mode', '"masked"'::jsonb, true,  'Mode tampilan NIM publik: full | masked | hidden')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.organization_profile (id, name, campus_name, tagline)
VALUES (1, 'HMP Teknologi Pendidikan', 'Universitas Negeri Surabaya Kampus 5 Magetan', 'Inovatif, Kolaboratif, dan Adaptif dalam Transformasi Pembelajaran Digital')
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 6. Aktifkan RLS di Seluruh 15 Tabel & Kebijakan Akses
-- -----------------------------------------------------------------------------
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- roles, permissions, roles_permissions: baca oleh admin aktif
CREATE POLICY roles_select_admin ON public.roles FOR SELECT TO authenticated USING (public.is_active_admin());
CREATE POLICY permissions_select_admin ON public.permissions FOR SELECT TO authenticated USING (public.is_active_admin());
CREATE POLICY roles_permissions_select_admin ON public.roles_permissions FOR SELECT TO authenticated USING (public.is_active_admin());

-- admin_users
CREATE POLICY admin_users_select_self_or_super ON public.admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_permission('admins.manage'));

CREATE POLICY admin_users_insert_super ON public.admin_users
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('admins.manage'));

CREATE POLICY admin_users_update_super ON public.admin_users
  FOR UPDATE TO authenticated
  USING (public.has_permission('admins.manage'))
  WITH CHECK (public.has_permission('admins.manage'));

CREATE POLICY admin_users_delete_super ON public.admin_users
  FOR DELETE TO authenticated
  USING (public.has_permission('admins.manage'));

-- periods
CREATE POLICY periods_select_public ON public.periods FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY periods_mutate ON public.periods FOR ALL TO authenticated
  USING (public.has_permission('periods.manage'))
  WITH CHECK (public.has_permission('periods.manage'));

-- organization_profile
CREATE POLICY org_profile_select_public ON public.organization_profile FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY org_profile_mutate ON public.organization_profile FOR ALL TO authenticated
  USING (public.has_permission('profile.manage'))
  WITH CHECK (public.has_permission('profile.manage'));

-- divisions
CREATE POLICY divisions_select_public ON public.divisions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY divisions_mutate ON public.divisions FOR ALL TO authenticated
  USING (public.has_permission('divisions.manage'))
  WITH CHECK (public.has_permission('divisions.manage'));

-- officers
CREATE POLICY officers_select_public ON public.officers
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.has_permission('officers.manage'));

CREATE POLICY officers_mutate ON public.officers
  FOR ALL TO authenticated
  USING (public.has_permission('officers.manage'))
  WITH CHECK (public.has_permission('officers.manage'));

-- articles
CREATE POLICY articles_select_public_or_media ON public.articles
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.has_permission('articles.manage'));

CREATE POLICY articles_mutate ON public.articles
  FOR ALL TO authenticated
  USING (public.has_permission('articles.manage'))
  WITH CHECK (
    public.has_permission('articles.manage')
    AND (status <> 'published' OR public.has_permission('articles.publish'))
  );

-- work_programs
CREATE POLICY work_programs_select_public ON public.work_programs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY work_programs_mutate ON public.work_programs FOR ALL TO authenticated
  USING (public.has_permission('programs.manage'))
  WITH CHECK (public.has_permission('programs.manage'));

-- agendas
CREATE POLICY agendas_select_public ON public.agendas FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY agendas_mutate ON public.agendas FOR ALL TO authenticated
  USING (public.has_permission('agendas.manage'))
  WITH CHECK (public.has_permission('agendas.manage'));

-- gallery_albums & gallery_photos
CREATE POLICY gallery_albums_select ON public.gallery_albums
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.has_permission('galleries.manage'));

CREATE POLICY gallery_albums_mutate ON public.gallery_albums
  FOR ALL TO authenticated
  USING (public.has_permission('galleries.manage'))
  WITH CHECK (public.has_permission('galleries.manage'));

CREATE POLICY gallery_photos_select ON public.gallery_photos
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.gallery_albums ga
      WHERE ga.id = gallery_photos.album_id
        AND (ga.is_published = true OR public.has_permission('galleries.manage'))
    )
  );

CREATE POLICY gallery_photos_mutate ON public.gallery_photos
  FOR ALL TO authenticated
  USING (public.has_permission('galleries.manage'))
  WITH CHECK (public.has_permission('galleries.manage'));

-- archives (hardened: sekretaris tidak bisa membaca, menimpa, atau menghapus super_admin_only)
CREATE POLICY archives_select ON public.archives
  FOR SELECT TO authenticated
  USING (public.can_access_archive_level(access_level));

CREATE POLICY archives_insert ON public.archives
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission('archives.manage')
    AND public.can_access_archive_level(access_level)
  );

CREATE POLICY archives_update ON public.archives
  FOR UPDATE TO authenticated
  USING (
    public.has_permission('archives.manage')
    AND public.can_access_archive_level(access_level)
  )
  WITH CHECK (
    public.has_permission('archives.manage')
    AND public.can_access_archive_level(access_level)
  );

CREATE POLICY archives_delete ON public.archives
  FOR DELETE TO authenticated
  USING (
    public.has_permission('archives.manage')
    AND public.can_access_archive_level(access_level)
  );

-- site_settings (is_public = false hanya dapat diakses role berizin, termasuk aspirasi.sheets_url)
CREATE POLICY site_settings_select ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (
    is_public = true
    OR public.has_permission('site_settings.manage')
    OR (key = 'aspirasi.sheets_url' AND public.has_permission('aspirations.view_private_sheet'))
  );

CREATE POLICY site_settings_mutate ON public.site_settings
  FOR ALL TO authenticated
  USING (
    public.has_permission('site_settings.manage')
    OR (key LIKE 'aspirasi.%' AND public.has_permission('aspirations.configure'))
  )
  WITH CHECK (
    public.has_permission('site_settings.manage')
    OR (key LIKE 'aspirasi.%' AND public.has_permission('aspirations.configure'))
  );

-- -----------------------------------------------------------------------------
-- 7. Supabase Storage Buckets & Kebijakan Keamanan
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-media',
    'public-media',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'archives',
    'archives',
    false,
    20971520,
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/png'
    ]
  )
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- CATATAN KEAMANAN: Tidak ada policy SELECT untuk `anon` pada storage.objects bucket `public-media`
-- sehingga publik tidak bisa melakukan directory listing; file diakses langsung lewat URL UUID.
CREATE POLICY storage_public_media_admin_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'public-media' AND public.is_active_admin());

CREATE POLICY storage_public_media_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'public-media'
    AND (
      public.has_permission('officers.manage')
      OR public.has_permission('articles.manage')
      OR public.has_permission('programs.manage')
      OR public.has_permission('agendas.manage')
      OR public.has_permission('galleries.manage')
      OR public.has_permission('profile.manage')
    )
  );

CREATE POLICY storage_public_media_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'public-media'
    AND (
      public.has_permission('officers.manage')
      OR public.has_permission('articles.manage')
      OR public.has_permission('programs.manage')
      OR public.has_permission('agendas.manage')
      OR public.has_permission('galleries.manage')
      OR public.has_permission('profile.manage')
    )
  );

-- Bucket privat `archives` mengikuti access_level pada tabel public.archives
CREATE POLICY storage_archives_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'archives'
    AND EXISTS (
      SELECT 1 FROM public.archives a
      WHERE a.storage_path = storage.objects.name
        AND public.can_access_archive_level(a.access_level)
    )
  );

CREATE POLICY storage_archives_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'archives'
    AND public.has_permission('archives.manage')
  );

CREATE POLICY storage_archives_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'archives'
    AND public.has_permission('archives.manage')
    AND EXISTS (
      SELECT 1 FROM public.archives a
      WHERE a.storage_path = storage.objects.name
        AND public.can_access_archive_level(a.access_level)
    )
  );
