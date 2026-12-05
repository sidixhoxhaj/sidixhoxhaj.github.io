import type { Locale } from '@sx/shared';
import { renderMarkdown } from './markdown';

/** Renders a short Markdown string (bold, emphasis, links) without the wrapping <p>. */
export async function renderInline(markdown: string, locale: Locale): Promise<string> {
  const html = await renderMarkdown(markdown, locale);
  return html.trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1');
}
