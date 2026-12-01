"use client";
import { useState } from "react";
import { useAudio } from "@/contexts/AudioContext";
import { sliderToLogRange, logRangeToSlider } from "@/utils/linearLogarithmic";
export default function Page() {
  const {
    playNote,
    createInstrument,
    updateInstrument,
    startArpeggio,
    stopPlayback,
    instruments,
  } = useAudio();
  const [envelope, setEnvelope] = useState({ attack: 0.1, release: 0.5 });

  const instrument = instruments.get("audition") || null;

  const handlePlay = async () => {
    if (!instrument) {
      await createInstrument("piano", {
        ...envelope,
        id: "audition",
      });
    }
    await playNote("C4", "audition");
  };

  const handleArpeggio = async () => {
    if (!instrument) {
      await createInstrument("piano", {
        ...envelope,
        id: "audition",
      });
    }
    await startArpeggio("audition");
  };

  const scheduleUpdate = (param: string, value: any) => {
    if (instrument) {
      updateInstrument("audition", param, value);
    }
  };

  const handleEnvelopeChange = (
    param: keyof typeof envelope,
    value: number
  ) => {
    setEnvelope((prev) => ({ ...prev, [param]: value }));
    scheduleUpdate(param, value);
  };

  const adsrValues = [
    { control: "attack", min: 0, max: 5, step: 0.01 },

    { control: "release", min: 0, max: 5, step: 0.01 },
  ] as const;

  return (
    <main className="min-h-[calc(100vh-3rem)] p-3 sm:p-5">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-4 border-b border-border pb-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-primary">
            Instrument editor
          </p>
          <h1 className="mt-1 text-xl font-semibold">Grand Piano</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Adjust the note envelope and audition the piano sound.
          </p>
        </header>
        <section className="rounded border border-border bg-card p-3 sm:p-4">
          <div className="max-w-md rounded border border-border p-3">
            <h2 className="mb-3 border-b border-border pb-2 text-[10px] font-semibold uppercase tracking-wide">
              Envelope
            </h2>
            <div className="grid gap-3">
              {adsrValues.map((param) => (
                <label key={param.control} className="grid gap-1 text-[10px] text-muted-foreground">
                  <span className="flex justify-between">
                    {param.control.charAt(0).toUpperCase() +
                      param.control.slice(1)}
                    <span className="tabular-nums text-foreground">
                      {envelope[param.control].toFixed(2)} s
                    </span>
                  </span>
                  <input
                    type="range"
                    min={param.min}
                    max={param.max}
                    step={param.step}
                    value={envelope[param.control]}
                    onChange={(event) =>
                      handleEnvelopeChange(
                        param.control,
                        Number(event.target.value)
                      )
                    }
                    className="h-3 w-full accent-primary"
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
            <button
              type="button"
              className="h-7 rounded bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground hover:bg-primary/90"
              onClick={() => void handlePlay()}
            >
              Test tone
            </button>
            <button
              type="button"
              className="h-7 rounded border border-border px-2.5 text-[10px] font-medium text-foreground hover:bg-muted"
              onClick={() => void handleArpeggio()}
            >
              Arpeggio
            </button>
            <button
              type="button"
              className="h-7 rounded border border-destructive/40 px-2.5 text-[10px] font-medium text-destructive hover:bg-destructive/10"
              onClick={stopPlayback}
            >
              Stop playback
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
