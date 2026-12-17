# VoiceList: review checklist

## Safety

- [ ] Nothing writes to Home Assistant except `addItems`, and it re-parses every item with Zod.
- [ ] `HA_TOKEN`, `ANTHROPIC_API_KEY` and `VOICEBOX_URL` stay on the server: not in client components or API responses.
- [ ] Entity ids are checked against `^todo\.[a-z0-9_]{1,64}$` before they go to HA.
- [ ] The transcript stays fenced in the prompt; list names from HA are data too.
- [ ] The service worker never caches `/api/*` or POSTs.

## Correctness (acceptance criteria)

- [ ] AC1 to AC10 in SPEC.md each have a test or a manual check.
- [ ] Grounding never lets a model-invented list or date through.
- [ ] Dates are local to `TZ`, not UTC.

## Code

- [ ] `npm run typecheck`, `npm test` and `npm run build` pass.
- [ ] Server actions return plain data; errors become messages, not stack traces.
