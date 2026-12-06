import { LOCALE_NAMES, type Locale } from '@sx/shared';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label, Textarea } from '../../components/ui/input';
import { isTextEmpty, type SiteDraft, type SiteTextFields } from '../../lib/settings';
import type { Update } from './types';

interface TextSectionProps {
  draft: SiteDraft;
  locale: Locale;
  update: Update;
}

type TextKey = Exclude<keyof SiteTextFields, 'now_items'>;

const PAGE_LINES: { key: TextKey; label: string; help: string }[] = [
  { key: 'ai_intro', label: 'AI page intro', help: 'The line under the title on the AI page and its filtered lists.' },
  {
    key: 'writing_intro',
    label: 'Writing page intro',
    help: 'The line under the title on the Writing page and its filtered lists.',
  },
  {
    key: 'work_intro',
    label: 'Work page intro',
    help: 'The line under the title on the Work page and its filtered lists.',
  },
  { key: 'career_intro', label: 'Career page intro', help: 'The line under the title on the Career page.' },
];

/** Home intro, Now list, About bio and the intro lines of the list pages, in the chosen language. */
export function TextSection({ draft, locale, update }: TextSectionProps) {
  const text = draft.texts[locale];
  const name = LOCALE_NAMES[locale];

  const set = (key: TextKey, value: string) => {
    update((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts[locale], [key]: value } } }));
  };
  const setItems = (items: string[]) => {
    update((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts[locale], now_items: items } } }));
  };
  const setItem = (index: number, value: string) => {
    setItems(text.now_items.map((item, i) => (i === index ? value : item)));
  };
  const move = (index: number, direction: -1 | 1) => {
    const items = [...text.now_items];
    const [moved] = items.splice(index, 1);
    if (moved === undefined) return;
    items.splice(index + direction, 0, moved);
    setItems(items);
  };
  const copyFromEnglish = () => {
    update((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts.en, now_items: [...d.texts.en.now_items] } } }));
  };

  const empty = isTextEmpty(text);

  return (
    <Panel aria-labelledby="text-title" lang={locale}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <PanelTitle id="text-title">Home and page text ({name})</PanelTitle>
          <FieldNote>Fields left empty show the English text.</FieldNote>
        </div>
        {locale !== 'en' && (
          <Button variant="outline" size="sm" onClick={copyFromEnglish} disabled={!empty}>
            <Copy aria-hidden="true" /> Copy from English
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="intro-md">Home intro</Label>
        <Textarea
          id="intro-md"
          rows={6}
          value={text.intro_md}
          onChange={(event) => {
            set('intro_md', event.target.value);
          }}
          aria-describedby="intro-md-help"
        />
        <FieldNote id="intro-md-help">
          The large text at the top of the Home page. Markdown: **bold** and *emphasis* are highlighted. Also used in
          llms.txt.
        </FieldNote>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold text-ink">Now list</legend>
        <FieldNote>
          The short lines in the Now strip on the Home page, in this order. Each line can use **bold** and links.
        </FieldNote>
        <ul className="flex flex-col gap-2">
          {text.now_items.map((item, index) => (
            <li key={index} className="flex items-center gap-1.5">
              <Input
                aria-label={`Now item ${String(index + 1)}`}
                value={item}
                onChange={(event) => {
                  setItem(index, event.target.value);
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move now item ${String(index + 1)} up`}
                disabled={index === 0}
                onClick={() => {
                  move(index, -1);
                }}
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move now item ${String(index + 1)} down`}
                disabled={index === text.now_items.length - 1}
                onClick={() => {
                  move(index, 1);
                }}
              >
                <ArrowDown aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove now item ${String(index + 1)}`}
                onClick={() => {
                  setItems(text.now_items.filter((_, i) => i !== index));
                }}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11 self-start"
          onClick={() => {
            setItems([...text.now_items, '']);
          }}
        >
          <Plus aria-hidden="true" /> Add now item
        </Button>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="about-bio">About bio</Label>
        <Textarea
          id="about-bio"
          rows={5}
          value={text.about_bio_md}
          onChange={(event) => {
            set('about_bio_md', event.target.value);
          }}
          aria-describedby="about-bio-help"
        />
        <FieldNote id="about-bio-help">
          Your longer bio, in Markdown. The site does not show it on any page yet.
        </FieldNote>
      </div>

      {PAGE_LINES.map(({ key, label, help }) => (
        <div key={key} className="flex flex-col gap-1.5">
          <Label htmlFor={`field-${key}`}>{label}</Label>
          <Input
            id={`field-${key}`}
            value={text[key]}
            onChange={(event) => {
              set(key, event.target.value);
            }}
            aria-describedby={`field-${key}-help`}
          />
          <FieldNote id={`field-${key}-help`}>{help}</FieldNote>
        </div>
      ))}
    </Panel>
  );
}
