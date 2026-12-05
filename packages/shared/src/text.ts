/** Average adult silent reading speed for non-fiction, in words per minute. */
export const WORDS_PER_MINUTE = 225;

/** Removes Markdown syntax that is not read as words. */
function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // fenced code
    .replace(/^::\w+\{[^}]*\}\s*$/gm, ' ') // directives such as ::skill{slug="…"}
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links keep their text
    .replace(/`[^`]*`/g, ' ') // inline code
    .replace(/[#>*_~|-]/g, ' ');
}

export function countWords(markdown: string): number {
  const words = stripMarkdown(markdown).match(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu);
  return words?.length ?? 0;
}

/** Reading time in whole minutes, at least 1 for any text. */
export function readingMinutes(wordCount: number): number {
  if (wordCount <= 0) return 0;
  return Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE));
}

/**
 * Finds placeholder text in square brackets, such as [YOUR PHOTO].
 * Markdown links, images, reference links and code are not placeholders.
 */
export function findPlaceholders(text: string): string[] {
  const withoutCode = text.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ');
  const matches = withoutCode.matchAll(/(?<![!\]])\[([^\]\n]+)\](?![([:])/g);
  return Array.from(matches, (match) => match[0]);
}

export function hasPlaceholders(text: string): boolean {
  return findPlaceholders(text).length > 0;
}
