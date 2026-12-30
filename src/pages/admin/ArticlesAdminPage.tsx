import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { deleteArticle, fetchArticles, upsertArticle } from '../../lib/dataService';
import { buildSandboxedPreviewDoc, sanitizeArticleHtml, slugify } from '../../lib/sanitize';
import { removeStorageObject, uploadPublicImage } from '../../lib/supabase';
import type { Article, ArticleStatus } from '../../types/database';

interface ArticleFormState {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  category: string;
  tagsText: string;
  status: ArticleStatus;
  cover_url: string | null;
  cover_storage_path: string | null;
}

const SNIPPETS = [
  { label: 'Subjudul', code: '\n<h2>Subjudul Bagian</h2>\n' },
  { label: 'Paragraf', code: '\n<p>Tulis paragraf berita di sini.</p>\n' },
  { label: 'Tebal', code: '<strong>teks penting</strong>' },
  { label: 'Daftar', code: '\n<ul>\n  <li>Poin pertama</li>\n  <li>Poin kedua</li>\n</ul>\n' },
  { label: 'Kutipan', code: '\n<blockquote>Kutipan narasumber atau pernyataan resmi.</blockquote>\n' },
];

export function ArticlesAdminPage() {
  const { admin } = useAuth();
  const { isDark } = useTheme();
  const [articles, setArticles] = useState<Article[]>([]);
  const [form, setForm] = useState<ArticleFormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setArticles(await fetchArticles(true));
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const sanitizedPreview = useMemo(
    () => (form ? sanitizeArticleHtml(form.content_html) : ''),
    [form?.content_html],
  );

  const sandboxDoc = useMemo(
    () => buildSandboxedPreviewDoc(sanitizedPreview, isDark),
    [sanitizedPreview, isDark],
  );

  const openCreate = () => {
    setForm({
      title: '',
      slug: '',
      excerpt: '',
      content_html: '<p>Tulis isi berita di sini...</p>',
      category: 'Berita',
      tagsText: '',
      status: 'draft',
      cover_url: null,
      cover_storage_path: null,
    });
  };

  const openEdit = (art: Article) => {
    setForm({
      id: art.id,
      title: art.title,
      slug: art.slug,
      excerpt: art.excerpt,
      content_html: art.content_html,
      category: art.category,
      tagsText: art.tags.join(', '),
      status: art.status,
      cover_url: art.cover_url,
      cover_storage_path: art.cover_storage_path,
    });
  };

  const handleCoverUpload = async (file: File) => {
    if (!form) return;
    setBusy(true);
    setError(null);
    try {
      const oldPath = form.cover_storage_path;
      const { publicUrl, storagePath } = await uploadPublicImage('articles', file);
      setForm({ ...form, cover_url: publicUrl, cover_storage_path: storagePath });
      if (oldPath) await removeStorageObject('public-media', oldPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah sampul.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setError(null);
    try {
      await upsertArticle({
        id: form.id,
        title: form.title.trim(),
        slug: form.slug.trim() || slugify(form.title),
        excerpt: form.excerpt.trim(),
        content_html: sanitizeArticleHtml(form.content_html),
        cover_url: form.cover_url,
        cover_storage_path: form.cover_storage_path,
        category: form.category.trim() || 'Berita',
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        status: form.status,
        author_id: admin?.user_id ?? null,
        published_at: form.status === 'published' ? new Date().toISOString() : null,
      });
      setForm(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan artikel.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteArticle(deleteTarget);
      setDeleteTarget(null);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Berita & Artikel</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Dilengkapi sanitasi DOMPurify dan pratinjau terisolasi <code>iframe sandbox=&quot;&quot;</code> anti Stored XSS.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Tulis Berita
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-[#9E1B45]/15 border border-[#9E1B45]/40 px-4 py-3 text-xs">
          {error}
        </div>
      )}

      {form && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <label className="space-y-1">
              <span className="text-xs font-semibold">Judul Berita</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Slug URL (otomatis jika kosong)</span>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="peluncuran-portal-hmp"
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Kategori</span>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Status Publikasi</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ArticleStatus })}
                className="input-glass"
              >
                <option value="draft">Draft</option>
                <option value="published">Terbit (Published)</option>
                <option value="archived">Diarsipkan</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Tag (pisahkan dengan koma)</span>
              <input
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                placeholder="Workshop, EdTech, Magetan"
                className="input-glass"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">Gambar Sampul (UUID, maks. 5 MB)</span>
              <div className="flex items-center gap-2">
                <label className="btn-glass px-3 py-2 rounded-xl text-xs font-medium cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Unggah Sampul
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleCoverUpload(f);
                    }}
                  />
                </label>
                {form.cover_url && <span className="text-xs text-[#64C9D8]">Sampul terpasang</span>}
              </div>
            </label>
          </div>

          <label className="block space-y-1 text-sm">
            <span className="text-xs font-semibold">Ringkasan (Excerpt)</span>
            <textarea
              rows={2}
              required
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="input-glass"
            />
          </label>

          {/* Rich text toolbar + editor + sandboxed iframe preview */}
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold">Konten HTML (Disanitasi DOMPurify)</span>
                <div className="flex flex-wrap gap-1">
                  {SNIPPETS.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setForm({ ...form, content_html: form.content_html + s.code })}
                      className="btn-glass px-2 py-1 rounded-lg text-[11px]"
                    >
                      + {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={12}
                value={form.content_html}
                onChange={(e) => setForm({ ...form, content_html: e.target.value })}
                className="input-glass font-mono text-xs"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#64C9D8]" /> Pratinjau Terisolasi (Sandbox)
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#64C9D8]" /> sandbox=&quot;&quot; aktif
                </span>
              </div>
              <iframe
                title="Pratinjau Artikel Terisolasi"
                sandbox=""
                srcDoc={sandboxDoc}
                className="w-full h-[296px] rounded-xl border border-[var(--border-glass)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setForm(null)} className="btn-glass px-4 py-2 rounded-xl text-sm">
              Batal
            </button>
            <button type="submit" disabled={busy} className="btn-primary px-5 py-2 rounded-xl text-sm font-semibold">
              {busy ? 'Menyimpan...' : 'Simpan Berita'}
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[var(--border-glass)] text-xs text-[var(--text-secondary)]">
            <tr>
              <th className="p-4">Judul</th>
              <th className="p-4">Kategori</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {articles.map((art) => (
              <tr key={art.id}>
                <td className="p-4">
                  <div className="font-semibold">{art.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">/{art.slug}</div>
                </td>
                <td className="p-4 text-xs">{art.category}</td>
                <td className="p-4 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#64C9D8]/18 font-medium">
                    {art.status}
                  </span>
                </td>
                <td className="p-4 text-right space-x-1">
                  <button type="button" onClick={() => openEdit(art)} className="btn-glass p-2 rounded-lg" aria-label="Edit berita">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(art)}
                    className="btn-glass p-2 rounded-lg text-[#9E1B45]"
                    aria-label="Hapus berita"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Berita?"
        description={`Artikel "${deleteTarget?.title}" dan gambar sampulnya akan dihapus permanen.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
