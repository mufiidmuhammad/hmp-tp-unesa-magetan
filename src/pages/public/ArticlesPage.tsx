import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShareButton } from '../../components/ShareButton';
import { fetchArticles } from '../../lib/dataService';
import type { Article } from '../../types/database';

export function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [category, setCategory] = useState('all');

  useEffect(() => {
    fetchArticles(false).then(setArticles);
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category))),
    [articles],
  );

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      return true;
    });
  }, [articles, category]);

  return (
    <div className="w-full px-[2cm] py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold">Berita & Publikasi</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Kabar terbaru, rilis resmi, dan liputan kegiatan HMP Teknologi Pendidikan.
        </p>
      </header>

      <div className="flex justify-end">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="input-glass sm:w-56 text-sm"
          aria-label="Filter kategori berita"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((art) => (
          <Link key={art.id} to={`/berita/${art.slug}`} className="glass-card rounded-2xl overflow-hidden flex flex-col">
            {art.cover_url && (
              <img src={art.cover_url} alt={art.title} className="w-full h-44 object-cover" />
            )}
            <div className="p-5 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[#9E1B45] dark:text-[#64C9D8]">{art.category}</span>
                  <span>
                    {art.published_at
                      ? new Date(art.published_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })
                      : ''}
                  </span>
                </div>
                <h2 className="font-display font-bold text-lg leading-snug">{art.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-3">{art.excerpt}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs font-semibold text-[#9E1B45] dark:text-[#64C9D8]">
                  Baca selengkapnya →
                </span>
                <ShareButton
                  url={`/berita/${art.slug}`}
                  title={art.title}
                  text={art.excerpt}
                />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
