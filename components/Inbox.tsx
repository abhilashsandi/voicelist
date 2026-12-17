'use client';

import { useActionState, useState } from 'react';
import { splitAction, type SplitState } from '@/app/actions';
import { Recorder } from './Recorder';
import { Review } from './Review';
import { useLists } from './useLists';

const EXAMPLE = 'Out of milk and coffee, oil change Saturday, call the pediatrician tomorrow about the six month checkup.';

export function Inbox() {
  const lists = useLists();
  const [transcript, setTranscript] = useState('');
  const [state, split, splitting] = useActionState<SplitState, FormData>(splitAction, null);

  return (
    <div className="space-y-4">
      <form action={split} className="border-line bg-panel space-y-3 rounded-xl border p-4">
        <Recorder onText={(t) => setTranscript((prev) => (prev ? `${prev} ${t}` : t))} disabled={!lists.data?.voicebox} />
        <label className="block text-sm font-medium" htmlFor="transcript">
          What you said
        </label>
        <textarea
          id="transcript"
          name="transcript"
          rows={4}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={EXAMPLE}
          className="border-line w-full rounded-lg border bg-transparent p-3"
        />
        <div className="flex flex-wrap gap-2">
          <button disabled={splitting || !transcript.trim()} className="bg-brand rounded-lg px-4 py-2 text-white disabled:opacity-50">
            {splitting ? 'Splitting…' : 'Split into items'}
          </button>
          <button type="button" onClick={() => setTranscript(EXAMPLE)} className="border-line rounded-lg border px-4 py-2">
            Use the example
          </button>
        </div>
      </form>
      {state && !state.ok && <p className="text-bad">{state.error}</p>}
      {state?.ok && lists.data && <Review key={state.key} result={state.result} lists={lists.data.lists} onDone={() => setTranscript('')} />}
    </div>
  );
}
