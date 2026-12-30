import { useState, type MouseEvent } from 'react';
import { Check, Share2 } from 'lucide-react';

interface ShareButtonProps {
  /** URL path or full URL to share. Relative paths are resolved against window.location.origin. */
  url: string;
  title: string;
  text?: string;
  className?: string;
}

function resolveShareUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  if (typeof window === 'undefined') return url;
  return new URL(url, window.location.origin).toString();
}

async function copyToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

/**
 * Reusable link-based share button using Web Share API with clipboard fallback.
 */
export function ShareButton({ url, title, text, className = '' }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    const fullUrl = resolveShareUrl(url);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url: fullUrl });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    const ok = await copyToClipboard(fullUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={`Bagikan tautan ${title}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold btn-glass hover:border-[#9E1B45]/45 dark:hover:border-[#64C9D8]/55 transition ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-500" />
          <span className="text-emerald-600 dark:text-emerald-400">Link disalin</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-[#9E1B45] dark:text-[#64C9D8]" />
          <span>Bagikan</span>
        </>
      )}
    </button>
  );
}
