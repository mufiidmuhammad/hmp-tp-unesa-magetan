import DOMPurify from 'dompurify';
import type { NimDisplayMode, SocialLinks } from '../types/database';

const SAFE_URL_REGEX = /^https?:\/\/[^\s<>"]+$/i;

const ALLOWED_HTML_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'code',
  'pre',
  'hr',
  'img',
];

const ALLOWED_HTML_ATTR = ['href', 'target', 'rel', 'src', 'alt', 'title'];

/**
 * Sanitasi HTML artikel untuk mencegah Stored XSS.
 * Menghapus <script>, <iframe>, event handler (onerror/onclick), dan skema URL berbahaya.
 */
export function sanitizeArticleHtml(dirtyHtml: string): string {
  if (!dirtyHtml) return '';

  const clean = DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: ALLOWED_HTML_TAGS,
    ALLOWED_ATTR: ALLOWED_HTML_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
    ALLOWED_URI_REGEXP: /^https?:\/\//i,
  });

  // Pastikan seluruh tautan eksternal memakai rel="noopener noreferrer"
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(clean, 'text/html');
    doc.querySelectorAll('a').forEach((anchor) => {
      const href = anchor.getAttribute('href') ?? '';
      if (!SAFE_URL_REGEX.test(href)) {
        anchor.removeAttribute('href');
      } else {
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
      }
    });
    return doc.body.innerHTML;
  }

  return clean;
}

/**
 * Validasi tautan eksternal agar hanya menerima http:// atau https://.
 */
export function sanitizeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return SAFE_URL_REGEX.test(trimmed) ? trimmed : null;
}

export function sanitizeSocialLinks(links: SocialLinks | null | undefined): SocialLinks {
  if (!links) return {};
  const result: SocialLinks = {};
  (Object.keys(links) as (keyof SocialLinks)[]).forEach((key) => {
    const valid = sanitizeUrl(links[key]);
    if (valid) {
      result[key] = valid;
    }
  });
  return result;
}

/**
 * Format NIM publik sesuai pengaturan Super Admin (`full`, `masked`, atau `hidden`).
 */
export function formatPublicNim(nim: string, mode: NimDisplayMode): string | null {
  const clean = nim.trim();
  if (!clean || mode === 'hidden') return null;
  if (mode === 'full') return clean;
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 4)}${'•'.repeat(Math.max(2, clean.length - 6))}${clean.slice(-2)}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Bangun dokumen HTML terisolasi untuk pratinjau admin di dalam <iframe sandbox="">.
 */
export function buildSandboxedPreviewDoc(cleanHtml: string, isDark: boolean): string {
  const bg = isDark ? '#25202B' : '#F1E9E8';
  const fg = isDark ? '#F1E9E8' : '#25202B';
  const accent = isDark ? '#64C9D8' : '#9E1B45';

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https:; style-src 'unsafe-inline';" />
<style>
  body { margin: 0; padding: 20px; font-family: system-ui, -apple-system, sans-serif; background: ${bg}; color: ${fg}; line-height: 1.7; font-size: 15px; }
  h2, h3, h4 { margin: 1.2em 0 0.45em; }
  a { color: ${accent}; }
  blockquote { border-left: 3px solid #9E1B45; margin: 1em 0; padding-left: 12px; opacity: 0.85; }
  img { max-width: 100%; border-radius: 10px; }
  pre, code { background: rgba(169,181,200,0.16); padding: 2px 6px; border-radius: 6px; }
</style>
</head>
<body>${cleanHtml || '<p style="opacity:.6">Belum ada konten untuk dipratinjau.</p>'}</body>
</html>`;
}
