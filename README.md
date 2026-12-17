# VoiceList

A home voice inbox. Say "out of milk, oil change Saturday" into your phone. A local [voicebox](https://github.com/jamiepine/voicebox) server transcribes it, Claude splits it into items, and each one lands on the right Home Assistant to-do list after you check it.

![Next.js 16](https://img.shields.io/badge/Next.js-16-black) ![React 19](https://img.shields.io/badge/React-19-149eca) ![TanStack Query](https://img.shields.io/badge/TanStack-Query-ff4154) ![Radix UI](https://img.shields.io/badge/Radix-UI-161618) ![Claude API](https://img.shields.io/badge/Claude-structured%20outputs-d97757) ![Home Assistant](https://img.shields.io/badge/Home%20Assistant-todo-41bdf5)

## What it does

| You say | Item | List | Due |
| --- | --- | --- | --- |
| "out of milk," | Milk | Shopping | |
| "oil change Saturday" | Oil change | Car | Sat Dec 19 |

- **Local transcription**: the browser sends audio to the Next.js server, which forwards it to voicebox on your network.
- **Structured split**: Claude returns a typed list of items (`SplitSchema`). Lists and dates it invents are dropped and flagged.
- **You approve**: edit text, list and date for each item, then add them in one tap. Items already on a list are skipped.
- **PWA**: install it on your phone's home screen.

## Try it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and tap "Use the example". With nothing configured it runs on a demo home with four lists and a simple offline splitter.

To use your own home, copy `.env.example` to `.env.local` and set:

- `HA_URL` and `HA_TOKEN` (a long-lived token from your HA profile)
- `VOICEBOX_URL` for recording
- `ANTHROPIC_API_KEY` for Claude
- `TZ` so "Saturday" means your Saturday

Phones only allow the microphone on https, so reach it through your HA reverse proxy, Tailscale, or another https route.

## How it works

```
audio -> /api/transcribe -> voicebox -> text
text -> splitAction -> Claude (structured output) -> ground() against your lists -> review
review -> addAction -> addItems (re-validate, dedupe) -> HA todo.add_item
```

| Path | What |
| --- | --- |
| `lib/voice/` | voicebox client |
| `lib/lists/` | Home Assistant REST client and demo home |
| `lib/split/` | Schema, prompt, offline splitter, grounding |
| `lib/add.ts` | The only write path |
| `app/`, `components/` | Next.js 16 UI: `useActionState`, `useOptimistic`, TanStack Query, Radix Select |

## Development

```bash
npm run typecheck
npm test     # splitter, grounding, add rules, voicebox and HA clients against local servers, Claude adapter
npm run build
```

Spec-driven: [SPEC.md](SPEC.md), [PLAN.md](PLAN.md), [TASKS.md](TASKS.md), [REVIEW.md](REVIEW.md).

## License

MIT
