'use client';

import { useLists } from './useLists';

export function Lists() {
  const { data, error, isPending } = useLists();
  return (
    <aside className="border-line bg-panel h-fit rounded-xl border p-4 text-sm">
      <h2 className="mb-2 font-medium">Your lists</h2>
      {isPending && <p className="text-muted">Loading…</p>}
      {error && <p className="text-bad">{error.message}</p>}
      {data && (
        <>
          <ul className="space-y-1">
            {data.lists.map((l) => (
              <li key={l.entity_id} className="flex justify-between gap-2">
                <span>{l.name}</span>
                <span className="text-muted tabular-nums">{l.open}</span>
              </li>
            ))}
            {data.lists.length === 0 && <li className="text-muted">No to-do lists found in Home Assistant.</li>}
          </ul>
          <p className="text-muted mt-4 text-xs">
            {data.mode === 'demo' ? 'Demo home: set HA_URL and HA_TOKEN to use yours.' : 'Connected to Home Assistant.'} Splitting with {data.splitter}.
            {!data.voicebox && ' Recording is off until VOICEBOX_URL is set.'}
          </p>
        </>
      )}
    </aside>
  );
}
