import { WEEKDAYS, addDays, nextWeekday } from '../dates';
import type { TodoList } from '../lists/types';
import type { RawSplit } from './schema';

export type SplitInput = { transcript: string; lists: TodoList[]; today: string };
export type Splitter = { name: string; split: (input: SplitInput) => Promise<RawSplit> };

const FILLER = /^(?:(?:and|also|then|oh|um|uh|so|we(?:'re| are)?|i(?:'m| am)?|need to|need|have to|remember to|don't forget to|please|add)\s+)+/i;

function dateIn(text: string, today: string): { due: string | null; rest: string } {
  const lower = text.toLowerCase();
  const rules: [RegExp, () => string][] = [
    [/\b(?:on\s+)?today\b/, () => today],
    [/\b(?:on\s+)?tomorrow\b/, () => addDays(today, 1)],
    ...WEEKDAYS.map((w, i): [RegExp, () => string] => [new RegExp(`\\b(?:on\\s+|this\\s+|by\\s+)?${w}\\b`), () => nextWeekday(today, i)]),
  ];
  for (const [re, day] of rules) {
    const m = re.exec(lower);
    if (m) return { due: day(), rest: (text.slice(0, m.index) + text.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim() };
  }
  return { due: null, rest: text };
}

function pickList(text: string, lists: TodoList[]): string | null {
  const lower = text.toLowerCase();
  const has = (h: string) => new RegExp(`\\b${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lower);
  let best: { id: string; score: number } | null = null;
  for (const l of lists) {
    // Longer hints win, so "oil change" (Car) beats "oil" (Shopping).
    const score = Math.max(0, ...l.hints.filter(has).map((h) => h.length));
    if (score > 0 && (!best || score > best.score)) best = { id: l.entity_id, score };
  }
  return best?.id ?? null;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Offline splitter for the demo and for when no API key is set: splits on commas,
 * full stops and "and", reads today, tomorrow and weekdays, and matches list hints.
 * It is deliberately simple; Claude handles "we're out of milk and eggs" as one shopping trip.
 */
export const heuristicSplitter: Splitter = {
  name: 'offline',
  async split({ transcript, lists, today }) {
    const parts = transcript
      .split(/[,.;\n]+|\s+(?:and then|and also|also|then)\s+/i)
      .flatMap((p) => p.split(/\s+and\s+(?=(?:call|book|buy|get|fix|pick|schedule|clean|pay|change|order)\b)/i))
      .map((p) => p.trim())
      .filter(Boolean);
    const items: RawSplit['items'] = [];
    const unclear: string[] = [];
    for (const part of parts) {
      const { due, rest } = dateIn(part, today);
      const summary = rest.replace(FILLER, '').replace(/^(?:out of|buy|get)\s+/i, '').trim();
      if (summary.length < 2) {
        unclear.push(part);
        continue;
      }
      items.push({ summary: capitalize(summary), list: pickList(part, lists), due_date: due, note: null });
    }
    return { items, unclear };
  },
};
