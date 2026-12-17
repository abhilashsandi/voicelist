import { connection } from 'next/server';
import type { ListsResponse } from '@/lib/api-types';
import { splitter, todo, voicebox } from '@/lib/server/home';

export async function GET() {
  await connection();
  const client = todo();
  try {
    const body: ListsResponse = { mode: client.kind, splitter: splitter().name, voicebox: Boolean(voicebox()), lists: await client.lists() };
    return Response.json(body);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
