import { describe, expect, it } from 'vitest';
import { mockTodo } from '../lib/lists/mock';
import { claudeSplitter } from '../lib/server/claude';

function fake(res: object) {
  const calls: Record<string, unknown>[] = [];
  return { calls, client: { beta: { messages: { parse: async (p: Record<string, unknown>) => (calls.push(p), res) } } } as never };
}

describe('claudeSplitter', () => {
  it('sends the lists and transcript with a structured output format and returns the parsed split', async () => {
    const out = { items: [{ summary: 'Milk', list: 'todo.shopping', due_date: null, note: null }], unclear: [] };
    const f = fake({ stop_reason: 'end_turn', parsed_output: out });
    const s = claudeSplitter(f.client);
    expect(await s.split({ transcript: 'out of milk', lists: await mockTodo().lists(), today: '2026-12-16' })).toEqual(out);
    const p = f.calls[0]!;
    expect(p.model).toBe('claude-opus-5-5');
    expect((p.output_config as { format: { type: string } }).format.type).toBe('json_schema');
    expect(String((p.messages as { content: string }[])[0]!.content)).toContain('todo.shopping');
  });
  it('throws on a refusal or an empty parse', async () => {
    const lists = await mockTodo().lists();
    await expect(claudeSplitter(fake({ stop_reason: 'refusal', parsed_output: null }).client).split({ transcript: 'x', lists, today: '2026-12-16' })).rejects.toThrow(/declined/);
    await expect(claudeSplitter(fake({ stop_reason: 'max_tokens', parsed_output: null }).client).split({ transcript: 'x', lists, today: '2026-12-16' })).rejects.toThrow(/max_tokens/);
  });
});
