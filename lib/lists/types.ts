/** A Home Assistant to-do list (an entity in the `todo` domain). */
export type TodoList = {
  entity_id: string;
  name: string;
  /** Number of items not yet completed, from the entity state. */
  open: number;
  /** Words that hint an item belongs here, e.g. "milk, eggs" for Shopping. From LIST_HINTS or the demo. */
  hints: string[];
};

export type TodoItem = { summary: string; status: 'needs_action' | 'completed'; due?: string | null };

export type NewItem = { summary: string; due_date: string | null; description: string | null };

export type TodoClient = {
  kind: 'live' | 'demo';
  lists: () => Promise<TodoList[]>;
  items: (entityId: string) => Promise<TodoItem[]>;
  add: (entityId: string, item: NewItem) => Promise<void>;
};

export const TODO_ENTITY = /^todo\.[a-z0-9_]{1,64}$/;

/** Parses LIST_HINTS, e.g. `todo.shopping=milk,eggs,bread;todo.car=oil,tires`. Bad entries are ignored. */
export function parseHints(raw: string | undefined): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const part of (raw ?? '').split(';')) {
    const [id, words] = part.split('=');
    const key = id?.trim() ?? '';
    if (!TODO_ENTITY.test(key) || !words) continue;
    out[key] = words
      .split(',')
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
  }
  return out;
}
