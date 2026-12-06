import { isValidSlug } from '@sx/shared';
import Image from '@tiptap/extension-image';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { uploadImage } from '../../lib/media';
import { mediaUrl } from '../../lib/supabase';
import { cn, errorMessage } from '../../lib/utils';
import { FormDialog } from '../ui/dialog';
import { FieldNote, Input, Label } from '../ui/input';
import { SkillCard } from './skillCard';

interface RichEditorProps {
  /** Markdown body; read once when the editor mounts (remount with a key to load another). */
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  /** Called with the editor's HTML whenever it changes, for the preview. */
  onHtml?: (html: string) => void;
  onBlur?: () => void;
  /** Language of the text, for spell checking. */
  lang: string;
  label: string;
}

export function RichEditor({ initialMarkdown, onChange, onHtml, onBlur, lang, label }: RichEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        underline: false,
        strike: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      }),
      Image,
      SkillCard,
      Markdown,
    ],
    content: initialMarkdown,
    contentType: 'markdown',
    editorProps: {
      attributes: {
        class: 'prose min-h-[420px] px-6 py-5 focus:outline-none',
        lang,
        'aria-label': label,
        'aria-multiline': 'true',
        role: 'textbox',
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getMarkdown());
      onHtml?.(current.getHTML());
    },
    onBlur: () => onBlur?.(),
  });

  // Report the first HTML after mount (onCreate can run while the parent is still rendering).
  useEffect(() => {
    onHtml?.(editor.getHTML());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per editor instance
  }, [editor]);

  return (
    <div className="border-t border-card-border">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

function ToolButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex size-9 cursor-pointer items-center justify-center rounded-button text-ink-muted hover:bg-ink/5 hover:text-ink [&_svg]:size-4',
        active && 'bg-ink/[0.08] text-ink',
      )}
    >
      <Icon aria-hidden="true" />
    </button>
  );
}

type DialogKind = 'link' | 'image' | 'skill' | null;

function Toolbar({ editor }: { editor: Editor }) {
  const [dialog, setDialog] = useState<DialogKind>(null);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      link: e.isActive('link'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      code: e.isActive('codeBlock'),
    }),
  });
  const chain = () => editor.chain().focus();
  const close = () => {
    setDialog(null);
  };

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-0 z-10 flex flex-wrap gap-0.5 border-b border-card-border bg-surface/95 px-2 py-1.5 backdrop-blur"
    >
      <ToolButton
        icon={Heading2}
        label="Heading"
        active={state.h2}
        onClick={() => chain().toggleHeading({ level: 2 }).run()}
      />
      <ToolButton
        icon={Heading3}
        label="Subheading"
        active={state.h3}
        onClick={() => chain().toggleHeading({ level: 3 }).run()}
      />
      <ToolButton icon={Bold} label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()} />
      <ToolButton icon={Italic} label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolButton
        icon={Link2}
        label="Link"
        active={state.link}
        onClick={() => {
          setDialog('link');
        }}
      />
      <ToolButton
        icon={List}
        label="Bullet list"
        active={state.bullet}
        onClick={() => chain().toggleBulletList().run()}
      />
      <ToolButton
        icon={ListOrdered}
        label="Numbered list"
        active={state.ordered}
        onClick={() => chain().toggleOrderedList().run()}
      />
      <ToolButton icon={Quote} label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()} />
      <ToolButton icon={Code2} label="Code block" active={state.code} onClick={() => chain().toggleCodeBlock().run()} />
      <ToolButton
        icon={ImagePlus}
        label="Image"
        onClick={() => {
          setDialog('image');
        }}
      />
      <ToolButton
        icon={Sparkles}
        label="Skill card"
        onClick={() => {
          setDialog('skill');
        }}
      />
      {dialog === 'link' && <LinkDialog editor={editor} onClose={close} />}
      {dialog === 'image' && <ImageDialog editor={editor} onClose={close} />}
      {dialog === 'skill' && <SkillDialog editor={editor} onClose={close} />}
    </div>
  );
}

interface DialogProps {
  editor: Editor;
  onClose: () => void;
}

/* Each dialog is mounted only while open, so its fields start empty every time. */

function LinkDialog({ editor, onClose }: DialogProps) {
  const [url, setUrl] = useState(() => (editor.getAttributes('link').href as string | undefined) ?? '');
  const valid = url === '' || /^(https?:\/\/|\/|mailto:|#)/.test(url);
  return (
    <FormDialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Link"
      description="Select text first. Leave the address empty to remove the link."
      submitLabel="Save link"
      submitDisabled={!valid}
      onSubmit={() => {
        const chain = editor.chain().focus().extendMarkRange('link');
        if (url === '') chain.unsetLink().run();
        else chain.setLink({ href: url }).run();
        onClose();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link-url">Address</Label>
        <Input
          id="link-url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
          }}
          placeholder="https://"
          autoFocus
        />
        {!valid && <FieldNote tone="error">Start with https://, / or #.</FieldNote>}
      </div>
    </FormDialog>
  );
}

function ImageDialog({ editor, onClose }: DialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  return (
    <FormDialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Add an image"
      description="The image is uploaded to the media library. Describe it for people who cannot see it."
      submitLabel={busy ? 'Uploading…' : 'Add image'}
      submitDisabled={busy || !file || alt.trim() === ''}
      onSubmit={() => {
        if (!file) return;
        setBusy(true);
        setError(undefined);
        uploadImage(file, { [editor.view.dom.lang || 'en']: alt.trim() })
          .then((path) => {
            editor
              .chain()
              .focus()
              .setImage({ src: mediaUrl(path), alt: alt.trim() })
              .run();
            onClose();
          })
          .catch((uploadError: unknown) => {
            setError(errorMessage(uploadError));
          })
          .finally(() => {
            setBusy(false);
          });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="image-file">Image</Label>
        <Input
          id="image-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
          className="py-2"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
          }}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="image-alt">Alt text</Label>
        <Input
          id="image-alt"
          value={alt}
          onChange={(event) => {
            setAlt(event.target.value);
          }}
        />
      </div>
      {error && (
        <FieldNote tone="error" role="alert">
          {error}
        </FieldNote>
      )}
    </FormDialog>
  );
}

function SkillDialog({ editor, onClose }: DialogProps) {
  const [slug, setSlug] = useState('');
  return (
    <FormDialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Add a skill card"
      description="The slug of a skill in the ai-lab repo, e.g. ios-hig-design. The site shows it as a card."
      submitLabel="Add skill card"
      submitDisabled={!isValidSlug(slug)}
      onSubmit={() => {
        editor.chain().focus().insertSkillCard(slug).run();
        onClose();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="skill-slug">Skill slug</Label>
        <Input
          id="skill-slug"
          value={slug}
          onChange={(event) => {
            setSlug(event.target.value.trim());
          }}
          className="font-mono"
          autoFocus
        />
      </div>
    </FormDialog>
  );
}
