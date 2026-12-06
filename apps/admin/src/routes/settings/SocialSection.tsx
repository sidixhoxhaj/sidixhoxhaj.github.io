import { SOCIAL_LINK_FIELDS, socialLinkError } from '@sx/shared';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label } from '../../components/ui/input';
import type { SiteDraft } from '../../lib/settings';
import type { Update } from './types';

/** Profile links in the footer and in the site's structured data. */
export function SocialSection({ draft, update }: { draft: SiteDraft; update: Update }) {
  return (
    <Panel aria-labelledby="social-title">
      <div className="flex flex-col gap-1">
        <PanelTitle id="social-title">Social links</PanelTitle>
        <FieldNote>
          Shown in the footer of every page. Leave a field empty to hide the link. The site never shows an email address
          or phone number, so only https links are accepted.
        </FieldNote>
      </div>
      {SOCIAL_LINK_FIELDS.map(({ key, label }) => {
        const problem = socialLinkError(draft.social[key]);
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <Label htmlFor={`social-${key}`}>{label}</Label>
            <Input
              id={`social-${key}`}
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder={`https://${key === 'x' ? 'x.com' : `${key}.com`}/…`}
              value={draft.social[key]}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? `social-${key}-error` : undefined}
              onChange={(event) => {
                update((d) => ({ ...d, social: { ...d.social, [key]: event.target.value } }));
              }}
            />
            {problem && (
              <FieldNote id={`social-${key}-error`} tone="error" role="alert">
                {problem}
              </FieldNote>
            )}
          </div>
        );
      })}
    </Panel>
  );
}
