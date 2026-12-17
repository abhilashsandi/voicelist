'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Select } from 'radix-ui';
import { useOptimistic, useState, useTransition } from 'react';
import { addAction } from '@/app/actions';
import type { AddResult } from '@/lib/add';
import type { TodoList } from '@/lib/lists/types';
import type { Item, SplitResult } from '@/lib/split/schema';

type Status = AddResult['status'] | 'adding';
type Outcome = { status: Status; message: string | null };

export function Review({ result, lists, onDone }: { result: SplitResult; lists: TodoList[]; onDone: () => void }) {
  const [items, setItems] = useState<Item[]>(result.items);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [optimistic, setOptimistic] = useOptimistic(outcomes, (cur, ids: string[]) => ({ ...cur, ...Object.fromEntries(ids.map((id) => [id, { status: 'adding' as const, message: null }])) }));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const qc = useQueryClient();

  const todo = items.filter((i) => optimistic[i.id]?.status !== 'added' && optimistic[i.id]?.status !== 'duplicate');
  const ready = todo.filter((i) => i.list && i.summary.trim());
  const update = (id: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  function addAll() {
    setError(null);
    start(async () => {
      setOptimistic(ready.map((i) => i.id));
      const res = await addAction(ready);
      if (!res.ok) return setError(res.error);
      setOutcomes((cur) => ({ ...cur, ...Object.fromEntries(res.results.map((r) => [r.id, { status: r.status, message: r.message }])) }));
      await qc.invalidateQueries({ queryKey: ['lists'] });
      if (res.results.every((r) => r.status !== 'failed') && ready.length === todo.length) onDone();
    });
  }

  if (!items.length) return <p className="text-muted">No to-do items found in that note.</p>;

  return (
    <section className="border-line rounded-xl border">
      <header className="border-line flex items-center justify-between border-b p-4">
        <h2 className="font-medium">
          {items.length} {items.length === 1 ? 'item' : 'items'} <span className="text-muted text-sm font-normal">({result.splitter})</span>
        </h2>
        <button onClick={addAll} disabled={pending || ready.length === 0} className="bg-brand rounded-lg px-4 py-2 text-white disabled:opacity-50">
          {pending ? 'Adding…' : `Add ${ready.length} to lists`}
        </button>
      </header>
      <ul className="divide-line divide-y">
        {items.map((item) => {
          const o = optimistic[item.id];
          const locked = o?.status === 'added' || o?.status === 'duplicate' || o?.status === 'adding';
          return (
            <li key={item.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_11rem_9rem_auto] sm:items-center">
              <input
                aria-label="Item"
                value={item.summary}
                disabled={locked}
                onChange={(e) => update(item.id, { summary: e.target.value })}
                className="border-line rounded-md border bg-transparent px-2 py-1"
              />
              <ListSelect value={item.list} lists={lists} disabled={locked} onChange={(list) => update(item.id, { list, warnings: [] })} />
              <input
                type="date"
                aria-label="Due date"
                value={item.due_date ?? ''}
                disabled={locked}
                onChange={(e) => update(item.id, { due_date: e.target.value || null })}
                className="border-line rounded-md border bg-transparent px-2 py-1"
              />
              {locked ? (
                <StatusBadge status={o!.status} />
              ) : (
                <button onClick={() => setItems((xs) => xs.filter((x) => x.id !== item.id))} className="text-muted text-sm hover:underline">
                  Remove
                </button>
              )}
              {[...item.warnings, ...(o?.message ? [o.message] : [])].map((w) => (
                <p key={w} className={`text-sm sm:col-span-4 ${o?.status === 'failed' ? 'text-bad' : 'text-warn'}`}>
                  {w}
                </p>
              ))}
            </li>
          );
        })}
      </ul>
      {result.unclear.length > 0 && <p className="text-muted border-line border-t p-4 text-sm">Left out: {result.unclear.join('; ')}</p>}
      {error && <p className="text-bad p-4">{error}</p>}
    </section>
  );
}

function ListSelect({ value, lists, disabled, onChange }: { value: string | null; lists: TodoList[]; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <Select.Root value={value ?? undefined} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger aria-label="List" className="border-line data-[placeholder]:text-warn flex items-center justify-between rounded-md border px-2 py-1 text-left">
        <Select.Value placeholder="Pick a list" />
        <Select.Icon className="text-muted">▾</Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content position="popper" sideOffset={4} className="border-line bg-panel z-10 rounded-md border shadow-lg">
          <Select.Viewport className="p-1">
            {lists.map((l) => (
              <Select.Item key={l.entity_id} value={l.entity_id} className="data-[highlighted]:bg-brand cursor-pointer rounded px-2 py-1 outline-none data-[highlighted]:text-white">
                <Select.ItemText>{l.name}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const text = { adding: 'Adding…', added: 'Added', duplicate: 'Already there', failed: 'Failed' }[status];
  const tone = { adding: 'text-muted', added: 'text-ok', duplicate: 'text-muted', failed: 'text-bad' }[status];
  return <span className={`text-sm font-medium ${tone}`}>{text}</span>;
}
