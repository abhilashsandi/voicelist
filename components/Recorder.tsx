'use client';

import { useRef, useState } from 'react';

type Props = { onText: (text: string) => void; disabled?: boolean };

/** Records with MediaRecorder and sends the audio to /api/transcribe, which forwards it to voicebox. */
export function Recorder({ onText, disabled }: Props) {
  const [state, setState] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);

  async function start() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) return setError('This browser can only record on https or localhost.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState('transcribing');
        const type = r.mimeType || 'audio/webm';
        const form = new FormData();
        form.set('audio', new File(chunks, `note.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type }));
        try {
          const res = await fetch('/api/transcribe', { method: 'POST', body: form });
          const body = await res.json();
          if (!res.ok) throw new Error(body.error ?? 'Transcription failed.');
          onText(body.text);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setState('idle');
        }
      };
      rec.current = r;
      r.start();
      setState('recording');
    } catch {
      setError('Microphone access was blocked.');
    }
  }

  const label = state === 'recording' ? 'Stop' : state === 'transcribing' ? 'Transcribing…' : 'Record';
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={disabled || state === 'transcribing'}
        onClick={() => (state === 'recording' ? rec.current?.stop() : start())}
        aria-pressed={state === 'recording'}
        className={`rounded-full px-5 py-2 font-medium text-white disabled:opacity-50 ${state === 'recording' ? 'bg-bad animate-pulse' : 'bg-brand'}`}
      >
        {label}
      </button>
      {error && <p className="text-bad text-sm">{error}</p>}
    </div>
  );
}
