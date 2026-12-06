import { mergeAttributes, Node } from '@tiptap/core';
import { isValidSlug } from '@sx/shared';

const DIRECTIVE = /^ {0,3}::skill\{slug="([a-z0-9-]+)"\}[ \t]*(?:\n|$)/;

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    skillCard: {
      /** Inserts a ::skill{slug="…"} card. */
      insertSkillCard: (slug: string) => ReturnType;
    };
  }
}

/**
 * The ::skill{slug="…"} directive. The site renders it as a card linking to the skill;
 * in the editor and preview it shows the slug.
 */
export const SkillCard = Node.create({
  name: 'skillCard',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return { slug: { default: '' } };
  },

  parseHTML() {
    return [{ tag: 'div[data-skill]', getAttrs: (element) => ({ slug: element.getAttribute('data-skill') ?? '' }) }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const slug = String(node.attrs.slug);
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-skill': slug, class: 'skill-card' }),
      ['span', { class: 'skill-card-name' }, slug],
      ['span', { class: 'skill-card-desc' }, 'Skill card: the site shows the skill’s name, description and link here.'],
    ];
  },

  addCommands() {
    return {
      insertSkillCard:
        (slug) =>
        ({ commands }) =>
          isValidSlug(slug) && commands.insertContent({ type: this.name, attrs: { slug } }),
    };
  },

  markdownTokenizer: {
    name: 'skillCard',
    level: 'block',
    start: (src: string) => /^ {0,3}::skill\{/m.exec(src)?.index ?? -1,
    tokenize: (src: string) => {
      const match = DIRECTIVE.exec(src);
      if (!match) return undefined;
      return { type: 'skillCard', raw: match[0], attributes: { slug: match[1] } };
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode('skillCard', { slug: (token.attributes as { slug?: string } | undefined)?.slug ?? '' }),

  renderMarkdown: (node: { attrs?: { slug?: string } }) => `::skill{slug="${node.attrs?.slug ?? ''}"}`,
});
