import { config } from 'zod';

// The Content Security Policy forbids eval. Tell zod not to probe for it: the probe is reported as
// a violation even though zod falls back. Imported first in main.tsx, before any schema is created.
config({ jitless: true });
