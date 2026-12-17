import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { liveTodo, parseHintsSafe } from './live-helpers';
import { transcribe } from '../lib/voice/voicebox';

type Seen = { method?: string; url?: string; auth?: string; type?: string; body: string };
let server: Server;
let base = '';
const seen: Seen[] = [];
let reply: (req: IncomingMessage, body: string) => { status: number; json: unknown } = () => ({ status: 200, json: {} });

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = '';
    req.setEncoding('latin1');
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, type: req.headers['content-type'], body });
      const r = reply(req, body);
      res.writeHead(r.status, { 'content-type': 'application/json' }).end(JSON.stringify(r.json));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

describe('voicebox client', () => {
  it('posts the audio as multipart file + model and reads the text', async () => {
    seen.length = 0;
    reply = () => ({ status: 200, json: { text: '  out of milk,\n oil change Saturday ' } });
    const text = await transcribe({ url: `${base}/`, model: 'base' }, new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }), 'note.webm');
    expect(text).toBe('out of milk, oil change Saturday');
    expect(seen[0]).toMatchObject({ method: 'POST', url: '/transcribe' });
    expect(seen[0]!.type).toMatch(/^multipart\/form-data; boundary=/);
    expect(seen[0]!.body).toContain('name="file"; filename="note.webm"');
    expect(seen[0]!.body).toMatch(/name="model"\r\n\r\nbase/);
  });
  it('accepts segment replies and reports errors plainly', async () => {
    const audio = new Blob([new Uint8Array([1])]);
    reply = () => ({ status: 200, json: { segments: [{ text: 'call' }, { text: 'mom' }] } });
    expect(await transcribe({ url: base }, audio, 'a.wav')).toBe('call mom');
    reply = () => ({ status: 200, json: { ok: true } });
    await expect(transcribe({ url: base }, audio, 'a.wav')).rejects.toThrow(/no text/);
    reply = () => ({ status: 500, json: {} });
    await expect(transcribe({ url: base }, audio, 'a.wav')).rejects.toMatchObject({ status: 502 });
    await expect(transcribe({ url: 'http://127.0.0.1:1' }, audio, 'a.wav')).rejects.toMatchObject({ status: 503 });
    await expect(transcribe({ url: base }, new Blob([]), 'a.wav')).rejects.toMatchObject({ status: 400 });
  });
});

describe('Home Assistant REST client', () => {
  it('lists todo entities with hints, reads items and adds with the token', async () => {
    seen.length = 0;
    reply = (req) => {
      if (req.url === '/api/states')
        return {
          status: 200,
          json: [
            { entity_id: 'todo.shopping_list', state: '3', attributes: { friendly_name: 'Shopping List' } },
            { entity_id: 'light.kitchen', state: 'on', attributes: {} },
            { entity_id: 'todo.broken', state: 'unavailable', attributes: {} },
            { entity_id: 'todo.chores', state: '0', attributes: { friendly_name: 'Chores' } },
          ],
        };
      if (req.url === '/api/services/todo/get_items?return_response')
        return { status: 200, json: { changed_states: [], service_response: { 'todo.chores': { items: [{ summary: 'Mow', status: 'needs_action', uid: '1' }] } } } };
      return { status: 200, json: [] };
    };
    const ha = liveTodo({ url: base, token: 'T', hints: parseHintsSafe('todo.chores=mow, trash ;bad=x') });
    expect(await ha.lists()).toEqual([
      { entity_id: 'todo.chores', name: 'Chores', open: 0, hints: ['mow', 'trash'] },
      { entity_id: 'todo.shopping_list', name: 'Shopping List', open: 3, hints: [] },
    ]);
    expect(await ha.items('todo.chores')).toEqual([{ summary: 'Mow', status: 'needs_action', uid: '1' }]);
    await ha.add('todo.chores', { summary: 'Trash', due_date: '2026-12-19', description: null });
    expect(seen.at(-1)).toMatchObject({ method: 'POST', url: '/api/services/todo/add_item', auth: 'Bearer T' });
    expect(JSON.parse(seen.at(-1)!.body)).toEqual({ entity_id: 'todo.chores', item: 'Trash', due_date: '2026-12-19' });
  });
  it('refuses ids that are not todo entities and explains a bad token', async () => {
    const ha = liveTodo({ url: base, token: 'T' });
    await expect(ha.add('light.kitchen', { summary: 'x', due_date: null, description: null })).rejects.toMatchObject({ status: 400 });
    reply = () => ({ status: 401, json: {} });
    await expect(ha.lists()).rejects.toThrow(/rejected the token/);
  });
});
