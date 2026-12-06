/** Number of pages for `total` items, `size` per page. Always at least one page. */
export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** The items on page `page` (counted from 1). */
export function pageSlice<T>(items: readonly T[], page: number, size: number): T[] {
  return items.slice((page - 1) * size, page * size);
}

/** Path of a page of a list: page 1 is the list itself, later pages live under `page/n/`. */
export function pagePath(base: string, page: number): string {
  return page <= 1 ? base : `${base}page/${String(page)}/`;
}

export type PageLink = number | 'gap';

/**
 * Page numbers to show in a pager: all of them when there are few, otherwise the first, the last
 * and the neighbours of the current page, with a gap where numbers are skipped.
 */
export function pageLinks(current: number, total: number): PageLink[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const shown = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const links: PageLink[] = [];
  shown.forEach((page, i) => {
    const previous = shown[i - 1];
    if (previous !== undefined && page - previous > 1) links.push('gap');
    links.push(page);
  });
  return links;
}
