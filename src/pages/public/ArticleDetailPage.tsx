import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ShareButton } from '../../components/ShareButton';
import { fetchArticleBySlug } from '../../lib/dataService';
import { sanitizeArticleHtml } from '../../lib/sanitize';
import type { Article } from '../../types/database';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetchArticleBySlug(slug).then((data) => {
      setArticle(data);
      setLoading(false);
    });
  }, [slug]);

  // Sanitasi ulang di sisi render publik sebagai pertahanan berlapis (defense in depth)
  const safeHtml = useMemo(
    () => (article ? sanitizeArticleHtml(article.content_html) : ''),
    [article],
  );

  if (loading) {
    return <div className="w-full px-[2cm] py-12 text-sm text-[var(--text-secondary)]">Memuat artikel...</div>;
  }

  if (!article) {
    return (
      <div className="w-full px-[2cm] py-12 space-y-4">
        <h1 className="font-display text-2xl font-bold">Artikel tidak ditemukan</h1>
        <Link to="/berita" className="text-sm font-semibold text-[#9E1B45] dark:text-[#64C9D8]">
          ← Kembali ke daftar berita
        </Link>
      </div>
    );
  }

  return (
    <article className="w-full px-[2cm] py-10 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/berita"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[#9E1B45] dark:hover:text-[#64C9D8]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Berita
        </Link>
        <ShareButton
          url={`/berita/${article.slug}`}
          title={article.title}
          text={article.excerpt}
        />
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-10 space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="px-2.5 py-1 rounded-full bg-[#9E1B45]/12 text-[#9E1B45] dark:bg-[#64C9D8]/15 dark:text-[#64C9D8] font-semibold">
              {article.category}
            </span>
            {article.published_at && (
              <span>
                {new Date(article.published_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight">
            {article.title}
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)]">{article.excerpt}</p>
        </header>

        {article.cover_url && (
          <img
            src={article.cover_url}
            alt={article.title}
            className="w-full max-h-96 object-cover rounded-2xl border border-[var(--border-glass)]"
          />
        )}

        <div
          className="prose-hmp text-sm sm:text-base"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      </div>
    </article>
  );
}
