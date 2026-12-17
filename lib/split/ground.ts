import { plausibleDue } from '../dates';
import type { TodoList } from '../lists/types';
import type { Item, RawSplit } from './schema';

export const MAX_ITEMS = 20;

/**
 * Checks the model's split against the real lists. The model may name a list that does
 * not exist or a date that makes no sense; those become null with a warning, so the
 * person picks instead of an item silently going to the wrong place.
 */
export function ground(raw: RawSplit, lists: TodoList[], today: string): { items: Item[]; unclear: string[] } {
  const ids = new Set(lists.map((l) => l.entity_id));
  const items: Item[] = [];
  const unclear = raw.unclear.map((u) => u.trim()).filter(Boolean);
  for (const r of raw.items) {
    const summary = r.summary.trim().replace(/\s+/g, ' ');
    if (!summary) continue;
    if (items.length >= MAX_ITEMS) {
      unclear.push(summary);
      continue;
    }
    const warnings: string[] = [];
    let list = r.list?.trim() || null;
    if (list && !ids.has(list)) {
      warnings.push(`There's no list called ${list}. Pick one.`);
      list = null;
    }
    if (!list && !warnings.length) warnings.push('No list fits. Pick one.');
    let due = r.due_date?.trim() || null;
    if (due && !plausibleDue(due, today)) {
      warnings.push(`Dropped the date ${due}: it isn't a day in the next year.`);
      due = null;
    }
    items.push({ id: `i${items.length}`, summary: summary.slice(0, 255), list, due_date: due, note: r.note?.trim().slice(0, 500) || null, warnings });
  }
  return { items, unclear };
}
