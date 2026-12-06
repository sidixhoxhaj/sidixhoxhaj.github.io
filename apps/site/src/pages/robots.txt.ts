import type { APIRoute } from 'astro';
import { getSettings } from '../lib/content';
import { absoluteUrl } from '../lib/i18n';

/** Crawlers that collect training data for AI models. Blocked when the admin turns AI crawlers off. */
const AI_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'CCBot',
  'Google-Extended',
  'Applebot-Extended',
  'PerplexityBot',
  'Bytespider',
  'meta-externalagent',
];

export const GET: APIRoute = async () => {
  const { allowAiCrawlers } = await getSettings();
  const lines = ['User-agent: *', 'Allow: /', ''];
  if (!allowAiCrawlers) {
    for (const bot of AI_CRAWLERS) lines.push(`User-agent: ${bot}`, 'Disallow: /', '');
  }
  lines.push(`Sitemap: ${absoluteUrl('/sitemap-index.xml')}`, '');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
