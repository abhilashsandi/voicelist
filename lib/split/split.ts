import type { TodoList } from '../lists/types';
import { ground } from './ground';
import type { Splitter } from './heuristic';
import type { SplitResult } from './schema';

export const MAX_TRANSCRIPT = 4000;

export async function splitTranscript(splitter: Splitter, transcript: string, lists: TodoList[], today: string): Promise<SplitResult> {
  const text = transcript.trim();
  if (!text) return { items: [], unclear: [], splitter: splitter.name };
  if (text.length > MAX_TRANSCRIPT) throw new Error(`That note is too long (${text.length} characters). Keep it under ${MAX_TRANSCRIPT}.`);
  const raw = await splitter.split({ transcript: text, lists, today });
  return { ...ground(raw, lists, today), splitter: splitter.name };
}
