import { TODO_ENTITY, type NewItem, type TodoClient, type TodoItem, type TodoList } from './types';

export class HaError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type State = { entity_id: string; state: string; attributes: { friendly_name?: string } };

/**
 * Home Assistant over REST with a long-lived token.
 * Reads `GET /api/states`, adds with the `todo.add_item` service and reads items with
 * `todo.get_items?return_response` (HA 2024.1+).
 */
export function liveTodo(opts: { url: string; token: string; hints?: Record<string, string[]>; timeoutMs?: number; fetch?: typeof fetch }): TodoClient {
  const base = opts.url.replace(/\/+$/, '');
  const f = opts.fetch ?? fetch;
  const call = async <T>(path: string, init?: RequestInit): Promise<T> => {
    let res: Response;
    try {
      res = await f(`${base}${path}`, {
        ...init,
        headers: { authorization: `Bearer ${opts.token}`, 'content-type': 'application/json' },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
      });
    } catch (e) {
      throw new HaError(`Home Assistant isn't reachable at ${base} (${(e as Error).name}).`, 503);
    }
    if (res.status === 401) throw new HaError('Home Assistant rejected the token. Create a new long-lived token in your HA profile.', 401);
    if (!res.ok) throw new HaError(`Home Assistant returned ${res.status} for ${path.split('?')[0]}.`, res.status);
    return (await res.json()) as T;
  };
  const check = (id: string) => {
    if (!TODO_ENTITY.test(id)) throw new HaError(`${id} is not a to-do list id.`, 400);
  };

  return {
    kind: 'live',
    async lists(): Promise<TodoList[]> {
      const states = await call<State[]>('/api/states');
      return states
        .filter((s) => TODO_ENTITY.test(s.entity_id) && s.state !== 'unavailable')
        .map((s) => ({
          entity_id: s.entity_id,
          name: s.attributes.friendly_name ?? s.entity_id,
          open: Number.parseInt(s.state, 10) || 0,
          hints: opts.hints?.[s.entity_id] ?? [],
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    async items(id): Promise<TodoItem[]> {
      check(id);
      const body = await call<{ service_response?: Record<string, { items?: TodoItem[] }> }>('/api/services/todo/get_items?return_response', {
        method: 'POST',
        body: JSON.stringify({ entity_id: id }),
      });
      return body.service_response?.[id]?.items ?? [];
    },
    async add(id, item: NewItem) {
      check(id);
      const data: Record<string, string> = { entity_id: id, item: item.summary };
      if (item.due_date) data.due_date = item.due_date;
      if (item.description) data.description = item.description;
      await call('/api/services/todo/add_item', { method: 'POST', body: JSON.stringify(data) });
    },
  };
}
