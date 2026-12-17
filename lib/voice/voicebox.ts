export class TranscribeError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

/**
 * Sends audio to a local voicebox server (`POST /transcribe`, multipart `file` and `model`).
 * The audio never leaves your network. voicebox's docs show the request but not the reply,
 * so this accepts `{text}`, `{transcription}` or `{segments: [{text}]}`.
 */
export async function transcribe(opts: { url: string; model?: string; timeoutMs?: number; fetch?: typeof fetch }, audio: Blob, filename: string): Promise<string> {
  if (audio.size === 0) throw new TranscribeError('The recording is empty.', 400);
  if (audio.size > MAX_AUDIO_BYTES) throw new TranscribeError('The recording is over 20 MB. Keep notes short.', 413);
  const form = new FormData();
  form.set('file', audio, filename);
  form.set('model', opts.model ?? 'turbo');
  const base = opts.url.replace(/\/+$/, '');
  let res: Response;
  try {
    res = await (opts.fetch ?? fetch)(`${base}/transcribe`, { method: 'POST', body: form, signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000) });
  } catch (e) {
    const timedOut = (e as Error).name === 'TimeoutError';
    throw new TranscribeError(timedOut ? 'voicebox took too long to transcribe.' : `voicebox isn't reachable at ${base}. Is it running?`, timedOut ? 504 : 503);
  }
  if (!res.ok) throw new TranscribeError(`voicebox returned ${res.status}.`, 502);
  const body = (await res.json().catch(() => null)) as { text?: unknown; transcription?: unknown; segments?: { text?: unknown }[] } | null;
  const text =
    typeof body?.text === 'string'
      ? body.text
      : typeof body?.transcription === 'string'
        ? body.transcription
        : Array.isArray(body?.segments)
          ? body.segments.map((s) => (typeof s.text === 'string' ? s.text : '')).join(' ')
          : null;
  if (text === null) throw new TranscribeError("voicebox's reply had no text in it.", 502);
  return text.replace(/\s+/g, ' ').trim();
}
