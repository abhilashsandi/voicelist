import { Inbox } from '@/components/Inbox';
import { Lists } from '@/components/Lists';

export default function Page() {
  return (
    <main className="mx-auto grid max-w-5xl gap-6 p-4 sm:p-8 md:grid-cols-[1fr_16rem]">
      <section className="space-y-4">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">VoiceList</h1>
          <p className="text-muted text-sm">Say a few things. Check where each one goes. Add them to your lists.</p>
        </header>
        <Inbox />
      </section>
      <Lists />
    </main>
  );
}
