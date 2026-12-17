import { z } from 'zod';
import { plausibleDue } from './dates';
import { HaError } from './lists/live';
import type { TodoClient } from './lists/types';
import { ItemSchema, type Item } from './split/schema';

export type AddResult = { id: string; status: 'added' | 'duplicate' | 'failed'; message: string | null };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * The only write path. Re-checks every item on the server (the browser can send anything),
 * skips items already open on the list, and adds the rest one by one so one failure
 * doesn't lose the others.
 */
export async function addItems(client: TodoClient, input: unknown, today: string): Promise<AddResult[]> {
  const items = z.array(ItemSchema).max(20).parse(input);
  const lists = new Set((await client.lists()).map((l) => l.entity_id));
  const open = new Map<string, Set<string>>();
  const results: AddResult[] = [];
  for (const item of items) {
    if (!item.list || !lists.has(item.list)) {
      results.push({ id: item.id, status: 'failed', message: 'Pick a list first.' });
      continue;
    }
    if (!open.has(item.list)) {
      const existing = await client.items(item.list);
      open.set(item.list, new Set(existing.filter((i) => i.status === 'needs_action').map((i) => norm(i.summary))));
    }
    const seen = open.get(item.list)!;
    if (seen.has(norm(item.summary))) {
      results.push({ id: item.id, status: 'duplicate', message: 'Already on the list.' });
      continue;
    }
    results.push(await addOne(client, item, today));
    if (results.at(-1)!.status === 'added') seen.add(norm(item.summary));
  }
  return results;
}

async function addOne(client: TodoClient, item: Item, today: string): Promise<AddResult> {
  const due = item.due_date && plausibleDue(item.due_date, today) ? item.due_date : null;
  try {
    await client.add(item.list!, { summary: item.summary, due_date: due, description: item.note });
    return { id: item.id, status: 'added', message: null };
  } catch (e) {
    // Lists like HA's Shopping List don't take a due date or description: add the item without them.
    if (e instanceof HaError && e.status === 400 && (due || item.note)) {
      try {
        await client.add(item.list!, { summary: item.summary, due_date: null, description: null });
        return { id: item.id, status: 'added', message: "Added without the date or note: this list doesn't take them." };
      } catch (e2) {
        return { id: item.id, status: 'failed', message: (e2 as Error).message };
      }
    }
    return { id: item.id, status: 'failed', message: (e as Error).message };
  }
}
