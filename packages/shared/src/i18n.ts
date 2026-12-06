import en from '../i18n/en.json';
import nl from '../i18n/nl.json';
import de from '../i18n/de.json';
import it from '../i18n/it.json';
import type { Locale } from './locales';

/** English is the reference: every other locale must have exactly its keys. */
export type Messages = typeof en;

/**
 * Typed against English, so a key missing from another locale file fails
 * typecheck (and with it the build). i18n.test.ts also catches extra keys
 * and empty strings.
 */
export const messages: Record<Locale, Messages> = { en, nl, de, it };

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
type Paths<T> = T extends string ? never : { [K in keyof T]: T[K] extends string ? K : Join<K, Paths<T[K]>> }[keyof T];

export type MessageKey = Paths<Messages>;

/** Looks up a UI string and fills {placeholders} from params. */
export function t(locale: Locale, key: MessageKey, params: Record<string, string> = {}): string {
  let value: unknown = messages[locale];
  for (const part of key.split('.')) {
    value = (value as Record<string, unknown>)[part];
  }
  if (typeof value !== 'string') {
    throw new Error(`Missing UI string "${key}" for locale "${locale}"`);
  }
  return value.replace(/\{(\w+)\}/g, (match, name: string) => params[name] ?? match);
}
