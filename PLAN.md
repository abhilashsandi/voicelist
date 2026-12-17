# VoiceList: plan

## Architecture

```
Phone (PWA)                      Next.js 16 server                       Your network / APIs
MediaRecorder ── audio ──>  /api/transcribe ── multipart ──>  voicebox  POST /transcribe
textarea  <──────── text ──────────┘
"Split" ── server action ──> splitTranscript ── structured output ──> Claude
                                   └─ ground(): real lists, dates, cap
Review (edit, Radix Select) 
"Add" ── server action ──> addItems ── re-validate, dedupe ──> Home Assistant REST todo.add_item
```

`lib/` holds everything with logic and is tested without Next.js. `app/` and `components/` are thin.

| Path | What |
| --- | --- |
| `lib/voice/voicebox.ts` | voicebox client: multipart upload, timeout, tolerant reply parsing |
| `lib/lists/` | `TodoClient` interface, Home Assistant REST client, demo home |
| `lib/split/` | `SplitSchema`, prompt, offline splitter, grounding |
| `lib/server/claude.ts` | Claude adapter with structured outputs |
| `lib/add.ts` | The only write path |

## Data flow and trust

- Audio and the HA token stay on the server. The browser only sees text, lists and results.
- The transcript is untrusted input: it is fenced in the prompt and the system prompt says it is data.
- The model's output is untrusted too: `ground()` checks lists and dates against the real home.
- What the browser sends back to `addAction` is untrusted again: `addItems` re-parses with Zod, re-checks lists and dates, and dedupes against what's on the list now.

## Libraries and why

| Choice | Why | Trade-off |
| --- | --- | --- |
| Next.js 16 server actions | Split and add are form-like mutations; actions give progressive enhancement and origin checks without hand-written endpoints | Harder to call from other clients; `/api/*` stays for the two GETs/uploads |
| React 19 `useActionState` / `useOptimistic` | Pending and optimistic "Adding…" states without extra state machines | Optimistic state resets if the action throws; results are stored separately |
| TanStack Query | List counts are server state that changes after adds; `invalidateQueries` keeps the sidebar right | One more dependency for a small screen |
| Radix Select | Accessible, keyboard-friendly picker that works on phones | Styling is all ours |
| voicebox (local) | Transcription on your own hardware; simple REST | Its reply shape isn't documented, so the client accepts a few shapes |
| Claude structured outputs + Zod | The split always parses; no regex over prose | Optional fields must be nullable for the schema |
| HA REST over WebSocket | Three calls are enough; REST is simpler to test and proxy | No live updates; the list refetches after adds |
| No offline queue | An item that silently waits on a phone is a missed errand | Adding needs a connection |

## Offline splitter

Splits on punctuation and "and" before a verb, reads today, tomorrow and weekdays, and scores lists by the longest hint word found ("oil change" beats "oil"). It exists so the demo and tests run without a key, not to compete with Claude.

## Risks

- Speech errors: the prompt allows fixing obvious mishearings only; every item is reviewed.
- Wrong list: grounding plus review; hints help.
- Time zones: dates use the server's `TZ`.
