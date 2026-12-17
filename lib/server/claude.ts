import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { Splitter } from '../split/heuristic';
import { SYSTEM, userPrompt } from '../split/prompt';
import { SplitSchema } from '../split/schema';

export const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';

/** Splitter backed by Claude structured outputs, so the reply always parses as a RawSplit. */
export function claudeSplitter(client: Pick<Anthropic, 'beta'> = new Anthropic()): Splitter {
  return {
    name: `claude:${MODEL}`,
    async split(input) {
      const res = await client.beta.messages.parse({
        model: MODEL,
        max_tokens: 2048,
        system: SYSTEM,
        messages: [{ role: 'user', content: userPrompt(input) }],
        output_config: { effort: 'low', format: betaZodOutputFormat(SplitSchema) },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      });
      if (res.stop_reason === 'refusal') throw new Error('Claude declined to split this note.');
      if (!res.parsed_output) throw new Error(`No items came back (stop_reason: ${res.stop_reason}).`);
      return res.parsed_output;
    },
  };
}
