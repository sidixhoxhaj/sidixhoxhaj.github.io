import { describe, expect, it } from 'vitest';
import { readSkillManifest, skillRoots } from './skills-repo';

describe('skillRoots', () => {
  it('lists item folders by their manifest', () => {
    const files = [
      'skills/a/SKILL.md',
      'skills/a/references/x.md',
      'skills/b/README.md',
      'mcp/m/README.md',
      'agents/g/SKILL.md',
    ];
    expect(skillRoots('skill', files)).toEqual(['skills/a']);
    expect(skillRoots('mcp', files)).toEqual(['mcp/m']);
    expect(skillRoots('agent', files)).toEqual(['agents/g']);
  });
});

describe('readSkillManifest', () => {
  const md = '---\nname: my-skill\ndescription: Does: things\ntype: skill\ncategory: Dev\n---\n# Body';
  it('reads a valid manifest, colons in values included', () => {
    expect(readSkillManifest(md, 'skill')).toEqual({
      name: 'my-skill',
      description: 'Does: things',
      type: 'skill',
      category: 'Dev',
    });
  });
  it('rejects the wrong type or missing fields', () => {
    expect(readSkillManifest(md, 'agent')).toBeUndefined();
    expect(readSkillManifest('# no frontmatter', 'skill')).toBeUndefined();
  });
});
