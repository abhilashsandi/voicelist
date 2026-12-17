import { TranscribeError, transcribe } from '@/lib/voice/voicebox';
import { voicebox } from '@/lib/server/home';

/** Browser audio -> local voicebox -> text. The browser never talks to voicebox directly. */
export async function POST(req: Request) {
  const vb = voicebox();
  if (!vb) return Response.json({ error: 'Set VOICEBOX_URL to record. You can type the note instead.' }, { status: 503 });
  const form = await req.formData().catch(() => null);
  const audio = form?.get('audio');
  if (!(audio instanceof Blob)) return Response.json({ error: 'Send the recording as form field "audio".' }, { status: 400 });
  try {
    const text = await transcribe(vb, audio, audio instanceof File && audio.name ? audio.name : 'note.webm');
    return Response.json({ text });
  } catch (e) {
    const status = e instanceof TranscribeError ? e.status : 500;
    return Response.json({ error: e instanceof TranscribeError ? e.message : 'Transcription failed.' }, { status });
  }
}
