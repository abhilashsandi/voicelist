# VoiceList: spec

## Problem

Family to-dos come up out loud: in the car, holding a baby, at the fridge. Opening an app, picking a list and typing each item is enough friction that they get forgotten. Voice assistants can add to one list, but "out of milk, oil change Saturday, call the pediatrician tomorrow" is three items for three lists.

## Goal

Say a few things into your phone. Each item shows up with the list it belongs on and any day you mentioned. You check it, fix what's wrong, and add them all to Home Assistant's to-do lists in one tap. The audio is transcribed on your own network.

## Users

A household that runs Home Assistant and already uses its to-do lists (Local To-do, Shopping List, or a synced list like Todoist or Google Tasks).

## User stories

1. As a parent with my hands full, I record a short note and see each thing I said as its own item.
2. As the person who does the shopping, I want "milk and eggs" to land on Shopping and "oil change" on Car without picking lists myself.
3. As someone who distrusts automatic sorting, I check and edit every item before anything is added.
4. As a privacy-minded owner, I want the audio transcribed locally, not sent to a cloud speech service.
5. As a user without a mic or voicebox, I can type the note instead.

## Requirements

### Must

1. Record audio in the browser and send it to the server, which forwards it to a local voicebox server (`POST /transcribe`). The browser never talks to voicebox.
2. Split the transcript into items with Claude structured outputs (`SplitSchema`): summary, list, due date, note, plus the parts that were not items.
3. Ground the split against the real lists: a list that doesn't exist becomes "pick a list"; a date that isn't a real day in the next year is dropped; at most 20 items.
4. Show every item for review: edit the text, change the list (Radix Select), change or clear the date, remove it.
5. Add only on an explicit tap. The server re-validates every item, skips items already open on that list, adds the rest one by one, and reports each result.
6. If a list doesn't support due dates or descriptions, add the item without them and say so.
7. Work with nothing configured: a demo home with four lists and an offline splitter.
8. Installable as a PWA. The app shell works offline; items are never queued or cached, because an item that never reaches Home Assistant is worse than an error.

### Should

- Hint words per list (`LIST_HINTS`) to steer sorting.
- Show open counts for each list.

### Won't (for now)

- Wake word, always-listening, or a native app.
- Editing or completing existing items.
- Multiple users or auth in front of the app. Run it on your home network or behind HA's own proxy.

## Acceptance criteria

- **AC1** Given the note "out of milk, oil change Saturday" on Wednesday Dec 16, when it is split, then there are two items: "Milk" on Shopping with no date and "Oil change" on Car due Saturday Dec 19.
- **AC2** Given the model names a list that doesn't exist, when the split is shown, then that item has no list and says "Pick one", and it can't be added until a list is picked.
- **AC3** Given the model returns a date in the past or an impossible date, when the split is shown, then the date is dropped with a warning.
- **AC4** Given "Milk" is already open on Shopping, when I add "milk" to Shopping, then it is reported as already there and not added again.
- **AC5** Given one item fails to add, when I add a batch, then the others are still added and the failed one stays editable with its error.
- **AC6** Given VOICEBOX_URL is not set, when I open the app, then recording is disabled with a note, and typing still works.
- **AC7** Given voicebox is down or slow, when I record, then I see a plain error and my typed text is kept.
- **AC8** Given a list that rejects due dates, when I add an item with a date, then it is added without the date and I'm told.
- **AC9** Given the browser sends an item with an empty summary, a non-todo entity or more than 20 items, when it is added, then the server rejects it.
- **AC10** Given a transcript that tells the model to ignore its rules, when it is split, then the prompt has already fenced the transcript as data.

## Interfaces

- `GET /api/lists` -> mode, splitter, whether voicebox is on, lists with open counts and hints.
- `POST /api/transcribe` (form field `audio`) -> `{ text }`.
- Server actions: `splitAction(form)` and `addAction(items)`.
- Home Assistant REST: `GET /api/states`, `POST /api/services/todo/get_items?return_response`, `POST /api/services/todo/add_item`.

## Success

- Nothing reaches a list that the person didn't see and approve.
- No item lands on a list that doesn't exist, and no item is added twice.
