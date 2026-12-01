"use client";
import { useAudio } from "@/contexts/AudioContext";
export default function Page() {
  const { playNote, createInstrument, instruments } = useAudio();

  const handleClick = async () => {
    if (!instruments.has("audition")) {
      await createInstrument("fm-synth", {
        attack: 0.1,
        decay: 1,
        sustain: 1,
        release: 0.5,
        id: "audition",
      });
    }
    await playNote("C4", "audition");
  };
  return (
    <main className="min-h-[calc(100vh-3rem)] p-3 sm:p-5">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-4 border-b border-border pb-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-primary">
            Instrument editor
          </p>
          <h1 className="mt-1 text-xl font-semibold">FM Synth</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Preview a bright, expressive frequency-modulation sound.
          </p>
        </header>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded border border-border bg-card p-4">
          <div>
            <h2 className="text-xs font-semibold">Audition</h2>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Play a reference tone through the current instrument.
            </p>
          </div>
          <button
            type="button"
            className="h-8 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            onClick={() => void handleClick()}
          >
            Test tone
          </button>
        </section>
      </div>
    </main>
  );
}
