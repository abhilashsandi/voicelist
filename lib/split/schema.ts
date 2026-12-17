import { z } from 'zod';

/**
 * What the model returns. Every optional field is nullable rather than optional
 * so the schema works with structured outputs.
 */
export const SplitSchema = z.object({
  items: z
    .array(
      z.object({
        summary: z.string().describe('The item as it should read on the list, short, in the speaker\'s words. "Milk", not "Buy milk because we are out".'),
        list: z.string().nullable().describe('entity_id of the best list from the given lists, or null if none fits'),
        due_date: z.string().nullable().describe('YYYY-MM-DD when the speaker gave a day, else null'),
        note: z.string().nullable().describe('Extra detail worth keeping, else null'),
      }),
    )
    .describe('One entry per separate thing to do or buy, in the order spoken'),
  unclear: z.array(z.string()).describe('Parts of the transcript that were not a to-do item or could not be understood'),
});
export type RawSplit = z.infer<typeof SplitSchema>;

/** An item after grounding against the real lists; this is what the user reviews. */
export const ItemSchema = z.object({
  id: z.string().regex(/^i\d{1,3}$/),
  summary: z.string().trim().min(1).max(255),
  list: z.string().nullable(),
  due_date: z.string().nullable(),
  note: z.string().max(500).nullable(),
  warnings: z.array(z.string()),
});
export type Item = z.infer<typeof ItemSchema>;

export type SplitResult = { items: Item[]; unclear: string[]; splitter: string };
