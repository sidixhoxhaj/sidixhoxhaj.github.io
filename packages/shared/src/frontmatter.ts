/**
 * Reads flat `key: value` frontmatter the forgiving way Claude Code does: each line is split at
 * its first colon, so a value may contain colons without quotes ("Any language: web, iOS").
 * Used when strict YAML rejects a SKILL.md. Quotes around a value are removed.
 */
export function parseSimpleFrontmatter(markdown: string): { data: Record<string, string>; content: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(markdown);
  if (!match) return { data: {}, content: markdown };
  const data: Record<string, string> = {};
  for (const line of (match[1] ?? '').split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon <= 0 || /^\s/.test(line)) continue;
    const key = line.slice(0, colon).trim();
    const value = line
      .slice(colon + 1)
      .trim()
      .replace(/^(["'])([\s\S]*)\1$/, '$2');
    data[key] = value;
  }
  return { data, content: markdown.slice(match[0].length) };
}
