import { LOCALE_NAMES, type Locale } from '@sx/shared';
import { useState } from 'react';
import { LocaleTabs } from '../../components/LocaleTabs';
import { SaveStatus } from '../../components/SaveStatus';
import { PageHeader } from '../../components/ui/PageHeader';
import { isTextEmpty, type SiteDraft } from '../../lib/settings';
import { ExperienceSection } from './ExperienceSection';
import { PhotoSection } from './PhotoSection';
import { SearchSection } from './SearchSection';
import { SocialSection } from './SocialSection';
import { TextSection } from './TextSection';
import { useSiteAutosave } from './useSiteAutosave';

/** The whole Settings screen. Text, photo, social links and search save by themselves; roles have their own Save. */
export function SettingsForm({ initial }: { initial: SiteDraft }) {
  const { draft, update, state } = useSiteAutosave(initial);
  const [locale, setLocale] = useState<Locale>('en');

  const written = (l: Locale) => !isTextEmpty(draft.texts[l]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <PageHeader
          title="Settings"
          subtitle="Text, photo and links on the public site. Changes show on the site after the next deploy."
        />
        <SaveStatus state={state} />
      </div>

      <div className="flex flex-col gap-2">
        <LocaleTabs locale={locale} onChange={setLocale} panelId="settings-language" written={written} />
        <p className="text-[13px] text-ink-subtle">
          The language applies to the page text, the photo description and the role text below. An empty field shows the
          English text on the {locale === 'en' ? 'other language' : LOCALE_NAMES[locale]} pages.
        </p>
      </div>

      <div
        id="settings-language"
        role="tabpanel"
        aria-labelledby={`settings-language-tab-${locale}`}
        className="flex flex-col gap-6"
      >
        <TextSection draft={draft} locale={locale} update={update} />
        <PhotoSection draft={draft} locale={locale} update={update} />
        <ExperienceSection locale={locale} />
      </div>

      <SocialSection draft={draft} update={update} />
      <SearchSection draft={draft} update={update} />
    </div>
  );
}
