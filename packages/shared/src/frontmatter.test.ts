import { describe, expect, it } from 'vitest';
import { parseSimpleFrontmatter } from './frontmatter';

describe('parseSimpleFrontmatter', () => {
  it('keeps colons inside unquoted values', () => {
    const md =
      '---\nname: decision-atlas\ndescription: Works in any language: web, iOS.\ntype: skill\n---\n\n# Title\n';
    expect(parseSimpleFrontmatter(md)).toEqual({
      data: { name: 'decision-atlas', description: 'Works in any language: web, iOS.', type: 'skill' },
      content: '\n# Title\n',
    });
  });

  it('removes quotes around values', () => {
    expect(parseSimpleFrontmatter('---\ndescription: "Quoted: yes"\n---\n').data).toEqual({
      description: 'Quoted: yes',
    });
  });

  it('returns the whole text when there is no frontmatter', () => {
    expect(parseSimpleFrontmatter('# Just a README')).toEqual({ data: {}, content: '# Just a README' });
  });
});
