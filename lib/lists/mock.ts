import type { NewItem, TodoClient, TodoItem, TodoList } from './types';

const SEED: { list: Omit<TodoList, 'open'>; items: string[] }[] = [
  { list: { entity_id: 'todo.shopping', name: 'Shopping', hints: ['milk', 'eggs', 'bread', 'diapers', 'formula', 'oil', 'coffee', 'buy', 'out of', 'groceries'] }, items: ['Bananas', 'Diapers size 3'] },
  { list: { entity_id: 'todo.house', name: 'House', hints: ['fix', 'clean', 'filter', 'lawn', 'trash', 'gutter', 'bulb', 'plumber'] }, items: ['Replace AC filter'] },
  { list: { entity_id: 'todo.car', name: 'Car', hints: ['oil change', 'tires', 'car', 'registration', 'inspection', 'car wash'] }, items: [] },
  { list: { entity_id: 'todo.baby', name: 'Baby', hints: ['pediatrician', 'vaccine', 'daycare', 'baby', 'bottle'] }, items: ['Book 6 month checkup'] },
];

/** An in-memory home with four lists, used when HA_URL is not set and in tests. */
export function mockTodo(): TodoClient & { snapshot: () => Record<string, TodoItem[]> } {
  const data = new Map(SEED.map((s) => [s.list.entity_id, { list: s.list, items: s.items.map((summary): TodoItem => ({ summary, status: 'needs_action' })) }]));
  const get = (id: string) => {
    const l = data.get(id);
    if (!l) throw new Error(`No to-do list ${id}`);
    return l;
  };
  return {
    kind: 'demo',
    async lists() {
      return [...data.values()].map(({ list, items }) => ({ ...list, open: items.filter((i) => i.status === 'needs_action').length }));
    },
    async items(id) {
      return structuredClone(get(id).items);
    },
    async add(id, item: NewItem) {
      get(id).items.push({ summary: item.summary, status: 'needs_action', due: item.due_date });
    },
    snapshot: () => Object.fromEntries([...data].map(([id, l]) => [id, structuredClone(l.items)])),
  };
}
