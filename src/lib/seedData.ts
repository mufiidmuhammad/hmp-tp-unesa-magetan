import type {
  AdminUser,
  Agenda,
  ArchiveRecord,
  Article,
  Division,
  GalleryAlbum,
  GalleryPhoto,
  Officer,
  OrganizationProfile,
  Period,
  SiteSettingsMap,
  WorkProgram,
} from '../types/database';

export interface DemoStoreState {
  profile: OrganizationProfile;
  periods: Period[];
  divisions: Division[];
  officers: Officer[];
  articles: Article[];
  programs: WorkProgram[];
  agendas: Agenda[];
  albums: GalleryAlbum[];
  photos: GalleryPhoto[];
  archives: ArchiveRecord[];
  admins: AdminUser[];
  settings: SiteSettingsMap;
}

const PERIOD_ACTIVE_ID = '11111111-1111-4111-8111-111111111111';
const PERIOD_NEXT_ID = '11111111-1111-4111-8111-111111111112';

const DIV_BPI = '22222222-2222-4222-8222-222222222201';
const DIV_ORGANISASI = '22222222-2222-4222-8222-222222222206';
const DIV_PSDM = '22222222-2222-4222-8222-222222222202';
const DIV_ADVOKESMA = '22222222-2222-4222-8222-222222222205';
const DIV_SOSPOL = '22222222-2222-4222-8222-222222222207';
const DIV_BAKAT_MINAT = '22222222-2222-4222-8222-222222222208';
const DIV_KOMINFO = '22222222-2222-4222-8222-222222222203';
const DIV_EKOBIS = '22222222-2222-4222-8222-222222222209';
const DIV_PENRISTEK = '22222222-2222-4222-8222-222222222204';
const DIV_KOORBID_NON_AKADEMIK = '22222222-2222-4222-8222-222222222210';
const DIV_KOORBID_MEDIA = '22222222-2222-4222-8222-222222222211';
const DIV_KOORBID_KWU = '22222222-2222-4222-8222-222222222212';

function makeOfficer(
  index: number,
  division_id: string,
  full_name: string,
  position: string,
  is_core_leadership = false,
): Officer {
  return {
    id: `55555555-5555-4555-8555-${String(index).padStart(12, '0')}`,
    period_id: PERIOD_ACTIVE_ID,
    division_id,
    full_name,
    nim: '',
    position,
    cohort_year: 2026,
    photo_url: null,
    photo_storage_path: null,
    bio: '',
    social_links: {},
    is_core_leadership,
    sort_order: index,
    is_active: true,
  };
}

const PRADIPTAKARA_OFFICERS: Officer[] = [
  // 1. Badan Pengurus Inti (BPI)
  makeOfficer(1, DIV_BPI, 'Ridwan Putra Jaya Nirwana', 'Ketua HMP Teknologi Pendidikan', true),
  makeOfficer(2, DIV_BPI, 'Wanda Ani Nizar Aulia', 'Wakil Ketua HMP Teknologi Pendidikan', true),
  makeOfficer(3, DIV_BPI, 'Nazli Nahrowi', 'Sekretaris I', true),
  makeOfficer(4, DIV_BPI, 'Intan Nur Aisiah', 'Sekretaris II', true),
  makeOfficer(5, DIV_BPI, 'Maraftul Afdilia', 'Bendahara I', true),
  makeOfficer(6, DIV_BPI, 'Risky Dwi Andrian', 'Bendahara II', true),

  // 2.1 Departemen Organisasi
  makeOfficer(7, DIV_ORGANISASI, 'Irvan Agus Riyanto', 'Ketua Departemen'),
  makeOfficer(8, DIV_ORGANISASI, 'Muhammad Al Fajar', 'Wakil Ketua'),
  makeOfficer(9, DIV_ORGANISASI, 'Imroatus Sholihah', 'Departemen'),
  makeOfficer(10, DIV_ORGANISASI, 'Mazraatun Naimah', 'Anggota'),
  makeOfficer(11, DIV_ORGANISASI, 'Ayunindya Putri Iswari Dewi', 'Anggota'),
  makeOfficer(12, DIV_ORGANISASI, 'Marshya Lutvianes', 'Anggota'),

  // 2.2 Departemen Pengembangan Sumber Daya Mahasiswa (PSDM)
  makeOfficer(13, DIV_PSDM, 'Marcela Elvita Putri', 'Ketua Departemen'),
  makeOfficer(14, DIV_PSDM, 'Diamantina Naswa Ferissa', 'Wakil Ketua'),
  makeOfficer(15, DIV_PSDM, 'Nofa Fitri Oktavia', 'Departemen'),
  makeOfficer(16, DIV_PSDM, 'Wita Aliffina Fransiska Putri', 'Anggota'),
  makeOfficer(17, DIV_PSDM, 'Desiana Brilianti Nugraha', 'Anggota'),
  makeOfficer(18, DIV_PSDM, 'Santi Nur Alifah Puspitasari', 'Anggota'),
  makeOfficer(19, DIV_PSDM, 'Syahda Eka Prayudistyan', 'Anggota'),
  makeOfficer(20, DIV_PSDM, 'Karmila Putri', 'Anggota'),

  // 2.3 Departemen Advokasi
  makeOfficer(21, DIV_ADVOKESMA, 'Masayudia Anisa Triyanti', 'Ketua Departemen'),
  makeOfficer(22, DIV_ADVOKESMA, 'Muhammad Yusron Lutfi', 'Wakil Ketua'),
  makeOfficer(23, DIV_ADVOKESMA, 'Azzahra Viola Agustin', 'Departemen'),
  makeOfficer(24, DIV_ADVOKESMA, 'Masda Astiya Puri', 'Anggota'),
  makeOfficer(25, DIV_ADVOKESMA, 'Chintya Putri Putpitasari', 'Anggota'),
  makeOfficer(26, DIV_ADVOKESMA, 'Istiqfarina Nabilla Ratna Hidayah', 'Anggota'),

  // 2.4 Departemen Sosial Politik dan Hubungan Luar
  makeOfficer(27, DIV_SOSPOL, 'Muhammad Maulidun Mufid', 'Ketua Departemen'),
  makeOfficer(28, DIV_SOSPOL, 'Syabilla Mei Larasati', 'Wakil Ketua'),
  makeOfficer(29, DIV_SOSPOL, 'Adinda Pradesti', 'Departemen'),
  makeOfficer(30, DIV_SOSPOL, 'Havi Ayuning Tyas', 'Anggota'),
  makeOfficer(31, DIV_SOSPOL, 'Selvina Ayu Monica', 'Anggota'),
  makeOfficer(32, DIV_SOSPOL, 'Aditya Nova Nugraha', 'Anggota'),
  makeOfficer(33, DIV_SOSPOL, 'Badaruddin', 'Anggota'),
  makeOfficer(34, DIV_SOSPOL, 'Narelia Rizky Oktadivani', 'Anggota'),

  // 2.5 Departemen Bakat dan Minat
  makeOfficer(35, DIV_BAKAT_MINAT, 'Khoirul Anwar', 'Ketua Departemen'),
  makeOfficer(36, DIV_BAKAT_MINAT, 'Arly Naswa Farrelia', 'Wakil Ketua'),
  makeOfficer(37, DIV_BAKAT_MINAT, 'Narelia Rizky Oktadivani', 'Departemen'),
  makeOfficer(38, DIV_BAKAT_MINAT, 'Alyssa Marfinda Salsafina', 'Anggota'),
  makeOfficer(39, DIV_BAKAT_MINAT, 'Havilah Syahidatul Ciptoningtyas', 'Anggota'),
  makeOfficer(40, DIV_BAKAT_MINAT, 'Farel Ramadani', 'Anggota'),
  makeOfficer(41, DIV_BAKAT_MINAT, 'Zaenal Abdul Rahmandani', 'Anggota'),
  makeOfficer(42, DIV_BAKAT_MINAT, 'Brillian Aldiva Yunan Ichnaton', 'Anggota'),

  // 2.6 Departemen Komunikasi dan Informasi (KOMINFO)
  makeOfficer(43, DIV_KOMINFO, 'Icha Dwi Ramadhani', 'Ketua Departemen'),
  makeOfficer(44, DIV_KOMINFO, 'Bunga Agustina Alfaidah', 'Wakil Ketua'),
  makeOfficer(45, DIV_KOMINFO, 'Isna Qurrotun Aini', 'Departemen'),
  makeOfficer(46, DIV_KOMINFO, 'Mellyn Zhahwa Vernanda', 'Anggota'),
  makeOfficer(47, DIV_KOMINFO, 'Jona Pradigda', 'Anggota'),
  makeOfficer(48, DIV_KOMINFO, 'Nazarathul Eira Natasya', 'Anggota'),
  makeOfficer(49, DIV_KOMINFO, 'Shinta Berliana Fatmawati', 'Anggota'),
  makeOfficer(50, DIV_KOMINFO, 'Ninda annisauth thohir', 'Anggota'),

  // 2.7 Departemen Ekonomi dan Bisnis
  makeOfficer(51, DIV_EKOBIS, 'Raffi Fathul Alim', 'Ketua Departemen'),
  makeOfficer(52, DIV_EKOBIS, 'Nuridha Fatta Azahra', 'Wakil Ketua'),
  makeOfficer(53, DIV_EKOBIS, 'Luthfiyah Dewi Lestari', 'Departemen'),
  makeOfficer(54, DIV_EKOBIS, 'Alivia Rizky Wulan Santoso', 'Anggota'),
  makeOfficer(55, DIV_EKOBIS, 'Nindya Az-zahra', 'Anggota'),
  makeOfficer(56, DIV_EKOBIS, 'Rahma Zahyatul Ni\'mah', 'Anggota'),
  makeOfficer(57, DIV_EKOBIS, 'Shela Regita Cahyani', 'Anggota'),
  makeOfficer(58, DIV_EKOBIS, 'Sheli Regita Cahyani', 'Anggota'),

  // 3.1 Koordinator Bidang Akademik
  makeOfficer(59, DIV_PENRISTEK, 'Dimas Risang Seno Aji', 'Ketua Koordinator'),
  makeOfficer(60, DIV_PENRISTEK, 'Dimas Arya Fadilah', 'Bidang'),
  makeOfficer(61, DIV_PENRISTEK, 'Nabilla Aulia Putri', 'Anggota'),
  makeOfficer(62, DIV_PENRISTEK, 'Najwa Latifah', 'Anggota'),
  makeOfficer(63, DIV_PENRISTEK, 'Diva Qoiryah', 'Anggota'),
  makeOfficer(64, DIV_PENRISTEK, 'Maghfira Ulil Azizah', 'Anggota'),
  makeOfficer(65, DIV_PENRISTEK, 'Mukhammad Nur Aziz Athaila', 'Anggota'),
  makeOfficer(66, DIV_PENRISTEK, 'Nayviola Geafanny Eka Putri', 'Anggota'),
  makeOfficer(67, DIV_PENRISTEK, 'Vasa Fazira Diasmara', 'Anggota'),

  // 3.2 Koordinator Bidang Non Akademik
  makeOfficer(68, DIV_KOORBID_NON_AKADEMIK, 'Aura Adhy', 'Ketua Koordinator'),
  makeOfficer(69, DIV_KOORBID_NON_AKADEMIK, 'Genta Aldi Saputra', 'Bidang'),
  makeOfficer(70, DIV_KOORBID_NON_AKADEMIK, 'Bahrul Dwi Kurniawan', 'Anggota'),
  makeOfficer(71, DIV_KOORBID_NON_AKADEMIK, 'Fahriati Dian Nur Arifah', 'Anggota'),
  makeOfficer(72, DIV_KOORBID_NON_AKADEMIK, 'Rahayu Mentari', 'Anggota'),
  makeOfficer(73, DIV_KOORBID_NON_AKADEMIK, 'Aprian Tantomi', 'Anggota'),
  makeOfficer(74, DIV_KOORBID_NON_AKADEMIK, 'Danty Yuana Zahrotulwahida', 'Anggota'),
  makeOfficer(75, DIV_KOORBID_NON_AKADEMIK, 'I Gusti Putu Wisnu Aditya', 'Anggota'),
  makeOfficer(76, DIV_KOORBID_NON_AKADEMIK, 'Muhammad Farid Gavindaffa', 'Anggota'),

  // 3.3 Koordinator Bidang Media
  makeOfficer(77, DIV_KOORBID_MEDIA, 'Aulia Rohmatus Syafaah', 'Ketua Koordinator'),
  makeOfficer(78, DIV_KOORBID_MEDIA, 'Adelia Sherlyna', 'Bidang'),
  makeOfficer(79, DIV_KOORBID_MEDIA, 'Lusyana Maghfiroh', 'Anggota'),
  makeOfficer(80, DIV_KOORBID_MEDIA, 'Rianti fadilah gustaman', 'Anggota'),
  makeOfficer(81, DIV_KOORBID_MEDIA, 'Salma Aghnia', 'Anggota'),
  makeOfficer(82, DIV_KOORBID_MEDIA, 'Anggun Nainggolan', 'Anggota'),
  makeOfficer(83, DIV_KOORBID_MEDIA, 'Ridha Valentina', 'Anggota'),

  // 3.4 Koordinator Bidang Kewirausahaan
  makeOfficer(84, DIV_KOORBID_KWU, 'Novi Leny Rahmadhani', 'Ketua Koordinator'),
  makeOfficer(85, DIV_KOORBID_KWU, 'Divanna Duta Trimay Reynatta', 'Bidang'),
  makeOfficer(86, DIV_KOORBID_KWU, 'Nafilah Azizah', 'Anggota'),
  makeOfficer(87, DIV_KOORBID_KWU, 'Aulia Luthfi Ramadhani', 'Anggota'),
  makeOfficer(88, DIV_KOORBID_KWU, 'Indhy Sukma Wardhani', 'Anggota'),
  makeOfficer(89, DIV_KOORBID_KWU, 'Nagita Dyah Febrianti', 'Anggota'),
  makeOfficer(90, DIV_KOORBID_KWU, 'Rahma Nurfadilla', 'Anggota'),
];

const PROG_1 = '33333333-3333-4333-8333-333333333301';
const PROG_2 = '33333333-3333-4333-8333-333333333302';
const PROG_3 = '33333333-3333-4333-8333-333333333303';

const ALBUM_1 = '44444444-4444-4444-8444-444444444401';
const ALBUM_2 = '44444444-4444-4444-8444-444444444402';

export const INITIAL_DEMO_STORE: DemoStoreState = {
  profile: {
    id: 1,
    name: 'HMP Teknologi Pendidikan',
    campus_name: 'Universitas Negeri Surabaya Kampus 5 Magetan',
    tagline: 'Inovatif, Kolaboratif, dan Adaptif dalam Ekosistem Pembelajaran Digital',
    vision:
      'Menjadi himpunan mahasiswa yang progresif, inklusif, dan berdampak nyata dalam pengembangan kompetensi keilmuan Teknologi Pendidikan di lingkungan UNESA Kampus 5 Magetan.',
    missions: [
      'Menyelenggarakan program pengembangan kapasitas akademik, riset, dan inovasi media pembelajaran bagi mahasiswa Teknologi Pendidikan.',
      'Membangun tata kelola organisasi yang transparan, terdokumentasi rapi, dan berkelanjutan lintas periode kepengurusan.',
      'Menjadi jembatan aspirasi mahasiswa secara akuntabel dan responsif bersama civitas akademika Kampus 5 Magetan.',
      'Memperluas kolaborasi strategis dengan sekolah mitra, komunitas kreatif, dan organisasi kemahasiswaan lintas prodi.',
    ],
    history:
      'Himpunan Mahasiswa Program Studi Teknologi Pendidikan (HMP TP) Universitas Negeri Surabaya Kampus 5 Magetan hadir sebagai wadah resmi pengembangan potensi, kepemimpinan, dan kontribusi mahasiswa Teknologi Pendidikan di wilayah Magetan dan sekitarnya. Setiap periode kepengurusan berkomitmen menjaga kesinambungan arsip, mutu program kerja, dan layanan aspirasi mahasiswa.',
    core_values: [
      {
        title: 'Inovasi Pedagogis',
        description: 'Mengintegrasikan teknologi mutakhir untuk memecahkan tantangan belajar secara humanis.',
      },
      {
        title: 'Tata Kelola Akuntabel',
        description: 'Transparansi program, arsip terstruktur, dan pemisahan peran yang jelas di setiap divisi.',
      },
      {
        title: 'Kolaborasi Inklusif',
        description: 'Membuka ruang tumbuh bersama bagi seluruh angkatan dan mitra pendidikan di Magetan.',
      },
    ],
    address: 'Jl. Raya Maospati–Barat, Kampus 5 UNESA, Kabupaten Magetan, Jawa Timur',
    email: 'hmptp.magetan@unesa.ac.id',
    phone: '+62 812-0000-0000',
    social_links: {
      instagram: 'https://instagram.com',
      youtube: 'https://youtube.com',
    },
    logo_url: null,
    unesa_logo_url: null,
    active_period_id: PERIOD_ACTIVE_ID,
  },
  periods: [
    {
      id: PERIOD_ACTIVE_ID,
      name: '2026',
      cabinet_name: 'Kabinet Pradiptakara',
      start_date: '2026-01-30',
      end_date: '2026-12-31',
      is_active: true,
      description:
        'Keputusan Direktur Kampus UNESA 5 Nomor B/26085/UN38.13/HK.01.02/2026 (ditetapkan 30 Januari 2026, berlaku s.d. 31 Desember 2026).',
    },
    {
      id: PERIOD_NEXT_ID,
      name: '2027',
      cabinet_name: 'Coming Soon',
      start_date: '2027-01-01',
      end_date: '2027-12-31',
      is_active: false,
      description: 'Periode kepengurusan HMP Teknologi Pendidikan UNESA Kampus 5 Magetan tahun 2027 (Coming Soon).',
    },
  ],
  divisions: [
    { id: DIV_BPI, name: 'Badan Pengurus Inti (BPI)', slug: 'bpi', description: 'Pimpinan inti, kesekretariatan, dan kebendaharaan HMP Teknologi Pendidikan.', sort_order: 1 },
    { id: DIV_ORGANISASI, name: 'Departemen Organisasi', slug: 'organisasi', description: 'Penguatan tata kelola internal, koordinasi keorganisasian, dan administrasi.', sort_order: 2 },
    { id: DIV_PSDM, name: 'Departemen Pengembangan Sumber Daya Mahasiswa (PSDM)', slug: 'psdm', description: 'Kaderisasi, kepemimpinan, dan penguatan kapasitas sumber daya mahasiswa.', sort_order: 3 },
    { id: DIV_ADVOKESMA, name: 'Departemen Advokasi', slug: 'advokasi', description: 'Penjaringan aspirasi, audiensi prodi, dan pendampingan advokasi mahasiswa.', sort_order: 4 },
    { id: DIV_SOSPOL, name: 'Departemen Sosial Politik dan Hubungan Luar', slug: 'sospol-hublu', description: 'Kajian sosial politik, jejaring eksternal, dan hubungan antarlembaga.', sort_order: 5 },
    { id: DIV_BAKAT_MINAT, name: 'Departemen Bakat dan Minat', slug: 'bakat-minat', description: 'Pengembangan minat, bakat, seni, dan olahraga mahasiswa Teknologi Pendidikan.', sort_order: 6 },
    { id: DIV_KOMINFO, name: 'Departemen Komunikasi dan Informasi (KOMINFO)', slug: 'kominfo', description: 'Publikasi, komunikasi publik, dan pengelolaan kanal informasi digital HMP.', sort_order: 7 },
    { id: DIV_EKOBIS, name: 'Departemen Ekonomi dan Bisnis', slug: 'ekonomi-bisnis', description: 'Pengembangan kewirausahaan organisasi dan kemandirian dana HMP.', sort_order: 8 },
    { id: DIV_PENRISTEK, name: 'Koordinator Bidang Akademik', slug: 'koorbid-akademik', description: 'Koordinasi program penguatan akademik dan keilmuan Teknologi Pendidikan.', sort_order: 9 },
    { id: DIV_KOORBID_NON_AKADEMIK, name: 'Koordinator Bidang Non Akademik', slug: 'koorbid-non-akademik', description: 'Koordinasi kegiatan kemahasiswaan non-akademik dan pengembangan soft skill.', sort_order: 10 },
    { id: DIV_KOORBID_MEDIA, name: 'Koordinator Bidang Media', slug: 'koorbid-media', description: 'Koordinasi produksi media kreatif, dokumentasi, dan publikasi visual.', sort_order: 11 },
    { id: DIV_KOORBID_KWU, name: 'Koordinator Bidang Kewirausahaan', slug: 'koorbid-kewirausahaan', description: 'Koordinasi kegiatan kewirausahaan mahasiswa dan unit usaha kreatif.', sort_order: 12 },
  ],
  officers: PRADIPTAKARA_OFFICERS,
  articles: [
    {
      id: '66666666-6666-4666-8666-666666666601',
      title: 'Peluncuran Portal Digital HMP Teknologi Pendidikan UNESA Kampus 5 Magetan',
      slug: 'peluncuran-portal-digital-hmp-tp-unesa-magetan',
      excerpt:
        'Portal resmi HMP TP hadir untuk mempermudah akses informasi program kerja, agenda kegiatan, dokumentasi, dan kanal aspirasi mahasiswa.',
      content_html:
        '<p>Himpunan Mahasiswa Program Studi Teknologi Pendidikan UNESA Kampus 5 Magetan resmi meluncurkan portal digital terpadu sebagai pusat informasi publik dan pengelolaan administrasi internal.</p><h2>Transparansi Program & Arsip Lintas Periode</h2><p>Melalui arsitektur baru ini, <strong>Program Kerja</strong> dan <strong>Agenda Kegiatan</strong> dipisahkan secara jelas agar mahasiswa dapat memantau progres program unggulan sekaligus jadwal acara terdekat.</p><blockquote>Transformasi digital organisasi bukan sekadar tampilan, melainkan disiplin dokumentasi dan keamanan data untuk generasi pengurus berikutnya.</blockquote><p>Seluruh arsip periode sebelumnya tetap terjaga rapi di repositori internal yang terlindungi kendali akses berbasis peran.</p>',
      cover_url: null,
      cover_storage_path: null,
      category: 'Pengumuman',
      tags: ['Portal', 'Digitalisasi', 'Kampus 5'],
      status: 'published',
      author_id: null,
      published_at: '2026-12-20T09:00:00+07:00',
      created_at: '2026-12-20T08:30:00+07:00',
      updated_at: '2026-12-20T09:00:00+07:00',
    },
    {
      id: '66666666-6666-4666-8666-666666666602',
      title: 'Workshop Desain Media Pembelajaran Interaktif untuk Sekolah Mitra Magetan',
      slug: 'workshop-desain-media-pembelajaran-interaktif-magetan',
      excerpt:
        'Divisi Penristek menggelar pelatihan praktis perancangan modul interaktif dan asesmen digital bagi mahasiswa semester awal.',
      content_html:
        '<p>Sebanyak 65 mahasiswa Teknologi Pendidikan mengikuti workshop perancangan media pembelajaran interaktif yang diselenggarakan di ruang multimedia Kampus 5 Magetan.</p><h3>Materi Utama</h3><ul><li>Analisis kebutuhan belajar dan alur desain instruksional.</li><li>Prototyping media interaktif ramah perangkat seluler.</li><li>Uji keterpakaian bersama guru mitra di Kabupaten Magetan.</li></ul>',
      cover_url: null,
      cover_storage_path: null,
      category: 'Kegiatan',
      tags: ['Workshop', 'EdTech', 'Penristek'],
      status: 'published',
      author_id: null,
      published_at: '2026-12-14T14:00:00+07:00',
      created_at: '2026-12-14T13:00:00+07:00',
      updated_at: '2026-12-14T14:00:00+07:00',
    },
    {
      id: '66666666-6666-4666-8666-666666666603',
      title: 'Draft: Rencana Evaluasi Tengah Periode Kabinet Pradiptakara',
      slug: 'draft-evaluasi-tengah-periode-2026',
      excerpt: 'Catatan internal persiapan evaluasi program kerja semester genap.',
      content_html: '<p>Draft internal untuk persiapan rapat koordinasi pengurus harian dan seluruh kepala divisi.</p>',
      cover_url: null,
      cover_storage_path: null,
      category: 'Internal',
      tags: ['Evaluasi'],
      status: 'draft',
      author_id: null,
      published_at: null,
      created_at: '2026-12-27T10:00:00+07:00',
      updated_at: '2026-12-27T10:00:00+07:00',
    },
    {
      id: '66666666-6666-4666-8666-666666666604',
      title: 'Temu Akrab Teknologi Pendidikan: Pererat Kebersamaan dan Bangun Kolaborasi Mahasiswa',
      slug: 'temu-akrab-teknologi-pendidikan-sarangan',
      excerpt:
        'HMP Teknologi Pendidikan Kampus UNESA 5 merancang kegiatan Temu Akrab bertema "Euphoria of Educational Technology: Connect, Collaborate, Innovate" di Sarangan.',
      content_html:
        '<p><strong>SARANGAN</strong> — Himpunan Mahasiswa (HMP) Teknologi Pendidikan Kampus UNESA 5 merancang kegiatan Temu Akrab sebagai wadah untuk mempererat hubungan kekeluargaan dan membangun kedekatan antarmahasiswa. Kegiatan bertema <em>“Euphoria of Educational Technology: Connect, Collaborate, Innovate”</em> ini direncanakan berlangsung di kawasan Sarangan pada 15–16 Desember [tahun].</p><p>Rangkaian kegiatan dirancang mencakup <em>team building</em> dan <em>EdTech Exhibition</em>. Melalui aktivitas tersebut, mahasiswa diharapkan dapat saling mengenal, membangun kerja sama, serta berbagi gagasan dan karya di bidang teknologi pendidikan. Kegiatan ini juga menjadi ruang untuk mengembangkan kreativitas dan semangat kolaborasi dalam suasana yang interaktif.</p><p>Temu Akrab diharapkan dapat memperkuat solidaritas mahasiswa sekaligus menumbuhkan lingkungan organisasi yang komunikatif, kolaboratif, dan inovatif. [Tambahkan hasil nyata kegiatan, jumlah peserta, dan dokumentasi singkat setelah pelaksanaan dikonfirmasi.]</p>',
      cover_url: null,
      cover_storage_path: null,
      category: 'Kegiatan',
      tags: ['Temu Akrab', 'Sarangan', 'EdTech Exhibition'],
      status: 'draft',
      author_id: null,
      published_at: null,
      created_at: '2026-12-30T11:20:00+07:00',
      updated_at: '2026-12-30T11:20:00+07:00',
    },
    {
      id: '66666666-6666-4666-8666-666666666605',
      title: 'Edtechpreneurship 2026: Dorong Jiwa Wirausaha Mahasiswa di Bidang Teknologi Pendidikan',
      slug: 'edtechpreneurship-2026-hmp-tp-unesa',
      excerpt:
        'HMP Teknologi Pendidikan Kampus UNESA 5 mengagendakan Edtechpreneurship 2026 bersama Dra. Hj. Rahmi Aprilawati dan Dr. Mujiono di Kampus UNESA 5 Magetan.',
      content_html:
        '<p><strong>MAGETAN</strong> — Himpunan Mahasiswa Teknologi Pendidikan Kampus UNESA 5 mengagendakan Edtechpreneurship 2026 sebagai upaya memperluas wawasan mahasiswa mengenai peluang kewirausahaan di bidang teknologi pendidikan. Kegiatan ini dijadwalkan pada Senin, 16 November 2026, pukul 08.30–11.30 WIB, bertempat di Kampus UNESA 5, Jalan Barat, Maospati, Magetan.</p><p>Agenda tersebut menghadirkan Dra. Hj. Rahmi Aprilawati dan Dr. Mujiono sebagai narasumber. Kegiatan ini menjadi ruang bagi mahasiswa untuk mengenal potensi pengembangan usaha yang berkaitan dengan pendidikan dan pemanfaatan teknologi. Edtechpreneurship juga mendorong mahasiswa untuk tidak hanya memahami teknologi pendidikan dari sisi akademik, tetapi turut melihat peluang inovasi dan penerapannya dalam dunia usaha.</p><p>Melalui kegiatan ini, HMP Teknologi Pendidikan berharap dapat menumbuhkan pola pikir kreatif, inovatif, dan berorientasi pada pemecahan masalah pendidikan melalui kewirausahaan. [Lengkapi dengan materi yang benar-benar disampaikan, jumlah peserta, serta hasil atau tindak lanjut kegiatan setelah pelaksanaan dikonfirmasi.]</p>',
      cover_url: null,
      cover_storage_path: null,
      category: 'Kegiatan',
      tags: ['Edtechpreneurship', 'Kewirausahaan', 'Magetan'],
      status: 'draft',
      author_id: null,
      published_at: null,
      created_at: '2026-12-30T11:20:00+07:00',
      updated_at: '2026-12-30T11:20:00+07:00',
    },
    {
      id: '66666666-6666-4666-8666-666666666606',
      title: 'LKMM-TD: Bekali Mahasiswa dengan Kemampuan Kepemimpinan dan Manajerial',
      slug: 'lkmm-td-kepemimpinan-manajerial-hmp-tp',
      excerpt:
        'HMP Teknologi Pendidikan Kampus UNESA 5 mengadakan LKMM-TD untuk membekali mahasiswa dengan kemampuan kepemimpinan, kerja sama tim, dan pengelolaan organisasi.',
      content_html:
        '<p><strong>MAGETAN</strong> — Himpunan Mahasiswa Teknologi Pendidikan Kampus UNESA 5 mengadakan Latihan Keterampilan Manajemen Mahasiswa Tingkat Dasar (LKMM-TD) sebagai upaya mendukung pengembangan kapasitas mahasiswa dalam berorganisasi. Kegiatan ini diarahkan untuk memberikan bekal awal mengenai kepemimpinan, kerja sama tim, komunikasi, dan pengelolaan organisasi.</p><p>Melalui LKMM-TD, mahasiswa diharapkan dapat memahami peran dan tanggung jawabnya dalam organisasi serta meningkatkan kemampuan merencanakan dan melaksanakan kegiatan secara terarah. Materi dan praktik pelatihan dapat menjadi sarana untuk mengembangkan sikap disiplin, tanggung jawab, serta kemampuan mengambil keputusan dalam kerja organisasi.</p><p>LKMM-TD menjadi salah satu bentuk upaya HMP Teknologi Pendidikan dalam mendorong mahasiswa agar aktif dan mampu berkontribusi bagi lingkungan kampus. [Lengkapi tanggal, lokasi, tema, pemateri, rangkaian materi, jumlah peserta, dan hasil kegiatan berdasarkan data pelaksanaan.]</p>',
      cover_url: null,
      cover_storage_path: null,
      category: 'Kegiatan',
      tags: ['LKMM-TD', 'Kepemimpinan', 'PSDM'],
      status: 'draft',
      author_id: null,
      published_at: null,
      created_at: '2026-12-30T11:20:00+07:00',
      updated_at: '2026-12-30T11:20:00+07:00',
    },
  ],
  programs: [
    {
      id: PROG_1,
      period_id: PERIOD_ACTIVE_ID,
      division_id: DIV_PENRISTEK,
      title: 'EdTech Innovation Lab & Klinik Media',
      slug: 'edtech-innovation-lab-klinik-media',
      summary: 'Program inkubasi karya media pembelajaran interaktif berbasis proyek untuk mahasiswa TP.',
      objectives: 'Menghasilkan minimal 15 purwarupa media belajar siap uji di sekolah mitra Magetan.',
      target_audience: 'Mahasiswa TP Angkatan 2024–2026',
      status: 'ongoing',
      progress_percent: 68,
      start_date: '2026-03-01',
      end_date: '2026-11-30',
      pic_name: 'Salsabila Azzahra',
      cover_url: null,
      cover_storage_path: null,
      is_featured: true,
    },
    {
      id: PROG_2,
      period_id: PERIOD_ACTIVE_ID,
      division_id: DIV_PSDM,
      title: 'LKMM-TD & Sekolah Kepemimpinan TP',
      slug: 'lkmm-td-sekolah-kepemimpinan-tp',
      summary: 'Pelatihan manajemen organisasi, komunikasi publik, dan kaderisasi berjenjang bagi mahasiswa baru.',
      objectives: 'Membekali mahasiswa dengan dasar kepemimpinan kolaboratif dan tata kelola kegiatan.',
      target_audience: 'Mahasiswa Baru Teknologi Pendidikan',
      status: 'completed',
      progress_percent: 100,
      start_date: '2026-09-01',
      end_date: '2026-10-15',
      pic_name: 'Raka Pratama Putra',
      cover_url: null,
      cover_storage_path: null,
      is_featured: true,
    },
    {
      id: PROG_3,
      period_id: PERIOD_ACTIVE_ID,
      division_id: DIV_ADVOKESMA,
      title: 'Serap Aspirasi & Dialog Prodi Berkala',
      slug: 'serap-aspirasi-dialog-prodi-berkala',
      summary: 'Penjaringan masukan mahasiswa mengenai fasilitas, perkuliahan, dan layanan akademik setiap semester.',
      objectives: 'Menyusun laporan rekomendasi terstruktur untuk dibahas bersama pimpinan prodi.',
      target_audience: 'Seluruh Mahasiswa Aktif TP Kampus 5',
      status: 'ongoing',
      progress_percent: 55,
      start_date: '2026-02-15',
      end_date: '2026-12-20',
      pic_name: 'Bagas Mahendra',
      cover_url: null,
      cover_storage_path: null,
      is_featured: true,
    },
  ],
  agendas: [
    {
      id: '77777777-7777-4777-8777-777777777701',
      period_id: PERIOD_ACTIVE_ID,
      work_program_id: PROG_1,
      title: 'Showcase Purwarupa Media Pembelajaran Interaktif',
      slug: 'showcase-purwarupa-media-interaktif',
      description: 'Pameran dan presentasi karya media pembelajaran mahasiswa TP bersama dosen dan guru mitra.',
      location: 'Aula Gedung Utama UNESA Kampus 5 Magetan',
      is_online: false,
      meeting_url: null,
      registration_url: null,
      start_at: '2027-01-18T08:30:00+07:00',
      end_at: '2027-01-18T14:00:00+07:00',
      status: 'upcoming',
      poster_url: null,
      poster_storage_path: null,
    },
    {
      id: '77777777-7777-4777-8777-777777777702',
      period_id: PERIOD_ACTIVE_ID,
      work_program_id: PROG_3,
      title: 'Forum Audiensi Terbuka Mahasiswa & Prodi TP',
      slug: 'forum-audiensi-terbuka-mahasiswa-prodi',
      description: 'Penyampaian rangkuman hasil aspirasi semester dan diskusi peningkatan layanan belajar.',
      location: 'Ruang Rapat Terpadu Kampus 5 / Hybrid Zoom',
      is_online: true,
      meeting_url: null,
      registration_url: null,
      start_at: '2027-01-25T13:00:00+07:00',
      end_at: '2027-01-25T15:30:00+07:00',
      status: 'upcoming',
      poster_url: null,
      poster_storage_path: null,
    },
    {
      id: '77777777-7777-4777-8777-777777777703',
      period_id: PERIOD_ACTIVE_ID,
      work_program_id: PROG_2,
      title: 'Penutupan & Pengukuhan Peserta LKMM-TD 2026',
      slug: 'penutupan-lkmm-td-2026',
      description: 'Sesi refleksi kepemimpinan dan penyerahan sertifikat peserta LKMM-TD.',
      location: 'Auditorium Kampus 5 Magetan',
      is_online: false,
      meeting_url: null,
      registration_url: null,
      start_at: '2026-10-15T09:00:00+07:00',
      end_at: '2026-10-15T12:00:00+07:00',
      status: 'completed',
      poster_url: null,
      poster_storage_path: null,
    },
  ],
  albums: [
    {
      id: ALBUM_1,
      period_id: PERIOD_ACTIVE_ID,
      title: 'Dokumentasi LKMM-TD 2026',
      slug: 'dokumentasi-lkmm-td-2026',
      description: 'Rangkaian kegiatan pelatihan kepemimpinan mahasiswa Teknologi Pendidikan Kampus 5 Magetan.',
      event_date: '2026-10-15',
      cover_url: null,
      cover_storage_path: null,
      is_published: true,
    },
    {
      id: ALBUM_2,
      period_id: PERIOD_ACTIVE_ID,
      title: 'Workshop Media Interaktif',
      slug: 'workshop-media-interaktif-2026',
      description: 'Sesi praktik pembuatan media pembelajaran digital bersama Divisi Penristek.',
      event_date: '2026-12-14',
      cover_url: null,
      cover_storage_path: null,
      is_published: true,
    },
  ],
  photos: [
    {
      id: '88888888-8888-4888-8888-888888888801',
      album_id: ALBUM_1,
      caption: 'Sesi pembukaan dan penyampaian materi dasar manajemen organisasi.',
      image_url: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1000&q=80',
      storage_path: 'demo/lkmm-1.jpg',
      sort_order: 1,
    },
    {
      id: '88888888-8888-4888-8888-888888888802',
      album_id: ALBUM_2,
      caption: 'Diskusi kelompok perancangan alur pembelajaran interaktif.',
      image_url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80',
      storage_path: 'demo/workshop-1.jpg',
      sort_order: 1,
    },
  ],
  archives: [
    {
      id: '99999999-9999-4999-8999-999999999901',
      period_id: PERIOD_ACTIVE_ID,
      title: 'SK Pengurus HMP TP Periode 2026/2027',
      document_number: '001/SK/HMP-TP/UNESA-K5/I/2026',
      category: 'sk',
      description: 'Surat Keputusan pengesahan susunan pengurus aktif Kabinet Pradiptakara.',
      file_name: 'SK-Pengurus-2026.pdf',
      storage_path: 'period-2026/sk-pengurus-2026.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 1245000,
      access_level: 'internal',
      uploaded_by: null,
      archived_at: '2026-01-15',
    },
    {
      id: '99999999-9999-4999-8999-999999999902',
      period_id: PERIOD_ACTIVE_ID,
      title: 'LPJ Tengah Periode Kabinet Pradiptakara 2026',
      document_number: '045/LPJ/HMP-TP/UNESA-K5/VII/2026',
      category: 'lpj',
      description: 'Laporan Pertanggungjawaban tengah periode Kabinet Pradiptakara.',
      file_name: 'LPJ-2026.pdf',
      storage_path: 'period-2026/lpj-2026.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 4820000,
      access_level: 'secretary_and_super',
      uploaded_by: null,
      archived_at: '2026-07-15',
    },
    {
      id: '99999999-9999-4999-8999-999999999903',
      period_id: PERIOD_ACTIVE_ID,
      title: 'Berita Acara Audit Keamanan & Akses Sistem 2026',
      document_number: '002/BA-SEC/HMP-TP/XII/2026',
      category: 'notulen',
      description: 'Dokumen terbatas khusus Super Admin mengenai daftar akun dan kebijakan keamanan.',
      file_name: 'Audit-Keamanan-2026.pdf',
      storage_path: 'period-2026/audit-keamanan-2026.pdf',
      mime_type: 'application/pdf',
      file_size_bytes: 680000,
      access_level: 'super_admin_only',
      uploaded_by: null,
      archived_at: '2026-12-28',
    },
  ],
  admins: [
    {
      user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      email: 'superadmin@hmptp.unesa.ac.id',
      full_name: 'Super Admin HMP TP',
      role_code: 'super_admin',
      is_active: true,
      mfa_required: true,
      invited_by: null,
      created_at: '2026-01-01T08:00:00+07:00',
      updated_at: '2026-01-01T08:00:00+07:00',
    },
    {
      user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
      email: 'sekretaris@hmptp.unesa.ac.id',
      full_name: 'Nadia Kusuma Wardani',
      role_code: 'admin_sekretaris',
      is_active: true,
      mfa_required: false,
      invited_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      created_at: '2026-01-05T08:00:00+07:00',
      updated_at: '2026-01-05T08:00:00+07:00',
    },
    {
      user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      email: 'media@hmptp.unesa.ac.id',
      full_name: 'Dimas Arya Saputra',
      role_code: 'admin_media',
      is_active: true,
      mfa_required: false,
      invited_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      created_at: '2026-01-05T08:10:00+07:00',
      updated_at: '2026-01-05T08:10:00+07:00',
    },
    {
      user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
      email: 'program@hmptp.unesa.ac.id',
      full_name: 'Salsabila Azzahra',
      role_code: 'admin_program',
      is_active: true,
      mfa_required: false,
      invited_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      created_at: '2026-01-05T08:15:00+07:00',
      updated_at: '2026-01-05T08:15:00+07:00',
    },
    {
      user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5',
      email: 'aspirasi@hmptp.unesa.ac.id',
      full_name: 'Bagas Mahendra',
      role_code: 'admin_aspirasi',
      is_active: true,
      mfa_required: false,
      invited_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      created_at: '2026-01-05T08:20:00+07:00',
      updated_at: '2026-01-05T08:20:00+07:00',
    },
  ],
  settings: {
    'aspirasi.form_url': '',
    'aspirasi.collects_identity': true,
    'aspirasi.identity_notice':
      'Formulir aspirasi mengumpulkan identitas mahasiswa untuk verifikasi dan tindak lanjut resmi HMP. Pengiriman tidak bersifat anonim selama pengaturan ini aktif.',
    'aspirasi.sheets_url': '',
    'officers.nim_display_mode': 'masked',
  },
};
