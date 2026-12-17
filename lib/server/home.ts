import 'server-only';
import { isoDay } from '../dates';
import { liveTodo } from '../lists/live';
import { mockTodo } from '../lists/mock';
import { parseHints, type TodoClient } from '../lists/types';
import { heuristicSplitter, type Splitter } from '../split/heuristic';
import { claudeSplitter } from './claude';

const g = globalThis as unknown as { __voicelistDemo?: TodoClient };

/** Live Home Assistant when HA_URL and HA_TOKEN are set, else one shared demo home for the process. */
export function todo(): TodoClient {
  const { HA_URL, HA_TOKEN, LIST_HINTS } = process.env;
  if (HA_URL && HA_TOKEN) return liveTodo({ url: HA_URL, token: HA_TOKEN, hints: parseHints(LIST_HINTS) });
  return (g.__voicelistDemo ??= mockTodo());
}

export const splitter = (): Splitter => (process.env.ANTHROPIC_API_KEY ? claudeSplitter() : heuristicSplitter);

export const voicebox = () => (process.env.VOICEBOX_URL ? { url: process.env.VOICEBOX_URL, model: process.env.VOICEBOX_MODEL } : null);

/** Today in the server's time zone. Set TZ to your home's zone so "Saturday" means your Saturday. */
export const today = () => isoDay(new Date());
