import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label } from '../../components/ui/input';
import { Switch } from '../../components/Switch';
import type { SiteDraft } from '../../lib/settings';
import type { Update } from './types';

/** robots.txt for AI crawlers, and the tags that prove ownership to Google and Bing. */
export function SearchSection({ draft, update }: { draft: SiteDraft; update: Update }) {
  return (
    <Panel aria-labelledby="search-title">
      <PanelTitle id="search-title">Search and AI</PanelTitle>
      <Switch
        id="allow-ai-crawlers"
        label="Allow AI crawlers"
        help="When off, robots.txt asks GPTBot, ClaudeBot, PerplexityBot and other AI crawlers to stay away. Normal search engines are not affected."
        checked={draft.allowAiCrawlers}
        onChange={(event) => {
          update((d) => ({ ...d, allowAiCrawlers: event.target.checked }));
        }}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="verify-google">Google Search Console verification</Label>
        <Input
          id="verify-google"
          autoComplete="off"
          spellCheck={false}
          value={draft.google}
          onChange={(event) => {
            update((d) => ({ ...d, google: event.target.value }));
          }}
          aria-describedby="verify-google-help"
        />
        <FieldNote id="verify-google-help">
          Only the code from the HTML tag method (the content value), not the whole tag.
        </FieldNote>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="verify-bing">Bing Webmaster verification</Label>
        <Input
          id="verify-bing"
          autoComplete="off"
          spellCheck={false}
          value={draft.bing}
          onChange={(event) => {
            update((d) => ({ ...d, bing: event.target.value }));
          }}
          aria-describedby="verify-bing-help"
        />
        <FieldNote id="verify-bing-help">Only the content value of the msvalidate.01 tag.</FieldNote>
      </div>
    </Panel>
  );
}
