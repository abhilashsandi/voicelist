import { describe, expect, it } from 'vitest';
import { addItems } from '../lib/add';
import { HaError } from '../lib/lists/live';
import { mockTodo } from '../lib/lists/mock';
import type { Item } from '../lib/split/schema';

const TODAY = '2026-12-16';
const item = (id: number, summary: string, list: string | null, extra: Partial<Item> = {}): Item => ({ id: `i${id}`, summary, list, due_date: null, note: null, warnings: [], ...extra });

describe('addItems', () => {
  it('Given reviewed items, each lands on its list; duplicates and items with no list are not added', async () => {
    const home = mockTodo();
    const res = await addItems(home, [item(0, 'Milk', 'todo.shopping'), item(1, 'bananas', 'todo.shopping'), item(2, 'Oil change', 'todo.car', { due_date: '2026-12-19' }), item(3, 'Milk', 'todo.shopping'), item(4, 'Dry cleaning', null)], TODAY);
    expect(res.map((r) => r.status)).toEqual(['added', 'duplicate', 'added', 'duplicate', 'failed']);
    expect(home.snapshot()['todo.car']).toEqual([{ summary: 'Oil change', status: 'needs_action', due: '2026-12-19' }]);
    expect(home.snapshot()['todo.shopping']!.map((i) => i.summary)).toEqual(['Bananas', 'Diapers size 3', 'Milk']);
  });
  it('rejects a list that does not exist and anything that is not a valid item', async () => {
    const home = mockTodo();
    expect(await addItems(home, [item(0, 'X', 'todo.nope')], TODAY)).toEqual([{ id: 'i0', status: 'failed', message: 'Pick a list first.' }]);
    await expect(addItems(home, [{ id: 'i0', summary: '', list: 'todo.house' }], TODAY)).rejects.toThrow();
    await expect(addItems(home, Array.from({ length: 21 }, (_, i) => item(i, `T${i}`, 'todo.house')), TODAY)).rejects.toThrow();
  });
  it('drops a past due date and retries without the date when the list does not take one', async () => {
    const home = mockTodo();
    const calls: unknown[] = [];
    const strict = {
      ...home,
      async add(id: string, i: Parameters<typeof home.add>[1]) {
        calls.push(i);
        if (i.due_date) throw new HaError('Home Assistant returned 400', 400);
        return home.add(id, i);
      },
    };
    const res = await addItems(strict, [item(0, 'Eggs', 'todo.shopping', { due_date: '2026-12-18' }), item(1, 'Bread', 'todo.shopping', { due_date: '2020-01-01' })], TODAY);
    expect(res[0]).toEqual({ id: 'i0', status: 'added', message: "Added without the date or note: this list doesn't take them." });
    expect(res[1]).toEqual({ id: 'i1', status: 'added', message: null });
    expect(calls).toHaveLength(3);
  });
  it('keeps going when one item fails', async () => {
    const home = mockTodo();
    const flaky = { ...home, add: async (id: string, i: Parameters<typeof home.add>[1]) => (i.summary === 'Bad' ? Promise.reject(new Error('boom')) : home.add(id, i)) };
    const res = await addItems(flaky, [item(0, 'Bad', 'todo.house'), item(1, 'Good', 'todo.house')], TODAY);
    expect(res).toEqual([
      { id: 'i0', status: 'failed', message: 'boom' },
      { id: 'i1', status: 'added', message: null },
    ]);
  });
});
