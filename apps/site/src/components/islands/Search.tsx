import { useEffect, useId, useRef, useState } from 'react';

interface Result {
  url: string;
  title: string;
  excerpt: string;
}

interface PagefindResult {
  data: () => Promise<{ url: string; meta: { title?: string }; excerpt: string }>;
}

interface Pagefind {
  search: (query: string, options?: { filters?: Record<string, string> }) => Promise<{ results: PagefindResult[] }>;
}

interface Props {
  label: string;
  placeholder: string;
  /** "No results for “{query}”." */
  noResults: string;
  /** Pagefind filter: "writing" or "ai". */
  section: string;
}

/** Static search over the built site (Pagefind), per language. */
export default function Search({ label, placeholder, noResults, section }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  const pagefind = useRef<Promise<Pagefind> | null>(null);
  const inputId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      const bundle = new URL('/pagefind/pagefind.js', window.location.origin).href;
      pagefind.current ??= import(/* @vite-ignore */ bundle) as Promise<Pagefind>;
      void pagefind.current
        .then((pf) => pf.search(trimmed, { filters: { section } }))
        .then((search) => Promise.all(search.results.slice(0, 8).map((result) => result.data())))
        .then((items) => {
          if (!cancelled) {
            setResults(
              items.map((item) => ({ url: item.url, title: item.meta.title ?? item.url, excerpt: item.excerpt })),
            );
          }
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, section]);

  return (
    <div role="search" className="flex flex-col gap-3">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
        placeholder={placeholder}
        autoComplete="off"
        className="h-11 w-full max-w-md rounded-pill border border-rule bg-surface px-[18px] text-[15px] placeholder:text-ink-subtle"
      />
      {results && (
        <ul aria-live="polite" className="flex flex-col">
          {results.length === 0 ? (
            <li className="py-3 text-[15px] text-ink-muted">{noResults.replace('{query}', query.trim())}</li>
          ) : (
            results.map((result) => (
              <li key={result.url} className="border-t border-rule">
                <a href={result.url} className="flex flex-col gap-1 py-4">
                  <span className="font-display text-xl font-bold">{result.title}</span>
                  {/* Pagefind excerpts come from our own built pages and only contain <mark>. */}
                  <span
                    className="text-[15px] text-ink-muted [&_mark]:highlight"
                    dangerouslySetInnerHTML={{ __html: result.excerpt }}
                  />
                </a>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
