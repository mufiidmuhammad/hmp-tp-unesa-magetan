import { describe, expect, it } from 'vitest';
import {
  buildSandboxedPreviewDoc,
  formatPublicNim,
  sanitizeArticleHtml,
  sanitizeSocialLinks,
  sanitizeUrl,
  slugify,
} from '../sanitize';

describe('sanitizeArticleHtml (Anti Stored XSS)', () => {
  it('menghapus tag <script> dan menjaga paragraf aman', () => {
    const out = sanitizeArticleHtml('<p>Halo</p><script>alert("xss")</script>');
    expect(out).toContain('<p>Halo</p>');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('alert');
  });

  it('menghapus atribut event handler seperti onerror dan onclick', () => {
    const out = sanitizeArticleHtml('<img src="https://example.com/a.jpg" onerror="alert(1)" />');
    expect(out).not.toContain('onerror');
  });

  it('menghapus tag berbahaya iframe, object, embed, form, dan svg', () => {
    const out = sanitizeArticleHtml(
      '<iframe src="https://evil.example"></iframe><svg onload="alert(1)"></svg><p>Aman</p>',
    );
    expect(out).not.toContain('<iframe');
    expect(out).not.toContain('<svg');
    expect(out).toContain('<p>Aman</p>');
  });

  it('menolak skema javascript: pada tautan dan menambahkan rel noopener noreferrer', () => {
    const evil = sanitizeArticleHtml('<a href="javascript:alert(1)">Klik</a>');
    expect(evil).not.toContain('javascript:');

    const good = sanitizeArticleHtml('<a href="https://unesa.ac.id">UNESA</a>');
    expect(good).toContain('href="https://unesa.ac.id"');
    expect(good).toContain('rel="noopener noreferrer"');
  });
});

describe('sanitizeUrl & sanitizeSocialLinks', () => {
  it('hanya menerima http/https dan menolak javascript:/data:', () => {
    expect(sanitizeUrl('https://instagram.com/hmptp')).toBe('https://instagram.com/hmptp');
    expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeUrl('data:text/html,<script>1</script>')).toBeNull();
    expect(sanitizeUrl('   ')).toBeNull();
  });

  it('menyaring social_links berbahaya', () => {
    const clean = sanitizeSocialLinks({
      instagram: 'https://instagram.com/hmptp',
      website: 'javascript:alert(1)',
    });
    expect(clean.instagram).toBe('https://instagram.com/hmptp');
    expect(clean.website).toBeUndefined();
  });
});

describe('formatPublicNim, slugify, dan buildSandboxedPreviewDoc', () => {
  it('memformat NIM sesuai mode full, masked, dan hidden', () => {
    expect(formatPublicNim('24010024001', 'full')).toBe('24010024001');
    expect(formatPublicNim('24010024001', 'masked')).toBe('2401•••••01');
    expect(formatPublicNim('24010024001', 'hidden')).toBeNull();
  });

  it('membentuk slug URL yang bersih', () => {
    expect(slugify('Peluncuran Portal HMP TP 2026!')).toBe('peluncuran-portal-hmp-tp-2026');
  });

  it('menyisipkan CSP ketat default-src none pada dokumen pratinjau sandbox', () => {
    const doc = buildSandboxedPreviewDoc('<p>Isi</p>', true);
    expect(doc).toContain("default-src 'none'");
    expect(doc).toContain('<p>Isi</p>');
  });
});
