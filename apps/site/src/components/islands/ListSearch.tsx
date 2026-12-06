import { matchesQuery } from '@sx/shared/search';
import { useEffect, useId, useState } from 'react';

export interface SearchItem {
  title: string;
  /** Summary or description, searched and shown under the title. */
  text: string;
  /** Short line above the title, e.g. "Growth · Nov 17, 2026". */
  meta: string;
  href: string;
}

interface Props {
  label: string;
  placeholder: string;
  items: SearchItem[];
  /** id of the static list (with its pager) that results replace while a query is typed. */
  listId: string;
  /** Templates with {count} and {query}, filled in here. */
  resultsOne: string;
  resultsOther: string;
  noResults: string;
}

/**
 * Search box for a list. It searches every item of the list (all pages), not just the page
 * shown, and hides the static list while there is a query. Sits in a ListToolbar grid:
 * the box takes the first cell, the results span the full width below the filters.
 */
export default function ListSearch({ label, placeholder, items, listId, resultsOne, resultsOther, noResults }: Props) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const active = query.trim() !== '';
  const results = active ? items.filter((item) => matchesQuery(`${item.title} ${item.text} ${item.meta}`, query)) : [];

  useEffect(() => {
    const list = document.getElementById(listId);
    if (list) list.hidden = active;
  }, [active, listId]);

  const summary =
    results.length === 0
      ? noResults.replace('{query}', query.trim())
      : (results.length === 1 ? resultsOne : resultsOther).replace('{count}', String(results.length));

  return (
    <>
      <div className="relative row-start-1 md:col-start-1">
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-subtle"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id={inputId}
          type="search"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setQuery('');
          }}
          className="h-11 w-full rounded-pill border border-rule bg-surface pl-11 pr-4 text-[15px] text-ink placeholder:text-ink-subtle focus:border-ink"
        />
      </div>
      <div className="col-span-full row-start-3 md:row-start-2">
        <p role="status" className="text-sm text-ink-subtle">
          {active ? summary : ''}
        </p>
        {results.length > 0 && (
          <ul className="mt-4">
            {results.map((item) => (
              <li key={item.href} className="border-t border-rule">
                <a href={item.href} className="group flex flex-col gap-1.5 py-6">
                  <span className="text-[13px] text-ink-subtle">{item.meta}</span>
                  <span className="font-display text-2xl font-bold leading-[1.2] tracking-[-0.02em] group-hover:underline group-hover:decoration-accent-ink group-hover:decoration-2 group-hover:underline-offset-4">
                    {item.title}
                  </span>
                  <span className="text-base leading-relaxed text-ink-muted">{item.text}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
