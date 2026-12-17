'use server';

import { addItems, type AddResult } from '@/lib/add';
import { splitTranscript } from '@/lib/split/split';
import type { SplitResult } from '@/lib/split/schema';
import { splitter, today, todo } from '@/lib/server/home';

export type SplitState = { ok: true; result: SplitResult; key: number } | { ok: false; error: string; key: number } | null;

export async function splitAction(_prev: SplitState, form: FormData): Promise<SplitState> {
  const key = Date.now();
  const transcript = String(form.get('transcript') ?? '');
  try {
    const client = todo();
    return { ok: true, key, result: await splitTranscript(splitter(), transcript, await client.lists(), today()) };
  } catch (e) {
    return { ok: false, key, error: (e as Error).message };
  }
}

export async function addAction(items: unknown): Promise<{ ok: true; results: AddResult[] } | { ok: false; error: string }> {
  try {
    return { ok: true, results: await addItems(todo(), items, today()) };
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === 'ZodError' ? 'Some items are not valid. Check the text of each one.' : (e as Error).message };
  }
}
