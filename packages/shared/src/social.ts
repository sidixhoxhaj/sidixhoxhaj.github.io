import type { SocialLinks } from './schemas';

/** Social profiles shown on the public site, with their display names. Keys match `socialLinksSchema`. */
export const SOCIAL_LINK_FIELDS = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'github', label: 'GitHub' },
  { key: 'x', label: 'X' },
] as const satisfies readonly { key: keyof SocialLinks; label: string }[];

export type SocialKey = (typeof SOCIAL_LINK_FIELDS)[number]['key'];

/**
 * Why a social link cannot be used, or undefined when it is fine (an empty value is fine: the link is hidden).
 * The public site never shows an email address or phone number, so mailto: and tel: are refused.
 */
export function socialLinkError(value: string): string | undefined {
  const text = value.trim();
  if (text === '') return undefined;
  if (/^(mailto|tel|sms):/i.test(text))
    return 'Email addresses and phone numbers are not shown on the site. Use a profile link.';
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return 'Enter a full link that starts with https://';
  }
  if (url.protocol !== 'https:') return 'The link must start with https://';
  if (url.username || url.password) return 'The link must not contain a username or password.';
  if (!url.hostname.includes('.')) return 'Enter a full link that starts with https://';
  return undefined;
}

/** Keeps only the filled-in links, trimmed. Throws away nothing that is invalid: check with `socialLinkError` first. */
export function cleanSocialLinks(values: Partial<Record<SocialKey, string>>): SocialLinks {
  const result: SocialLinks = {};
  for (const { key } of SOCIAL_LINK_FIELDS) {
    const value = values[key]?.trim();
    if (value) result[key] = value;
  }
  return result;
}
