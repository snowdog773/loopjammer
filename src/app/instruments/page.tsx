"use client";

import Link from "next/link";

const tiles = [
  {
    id: 1,
    title: "Grand Piano",
    content: "Acoustic grand piano sounds",
    instrumentKey: "grand-piano",
  },
  {
    id: 2,
    title: "Digital Piano / Organ",
    content: "Classic keyboard sounds",
    instrumentKey: "digital-piano-organ",
  },
  {
    id: 3,
    title: "Subtractive Synth",
    content: "Classic analogue synth sounds",
    instrumentKey: "subtractive-synth",
  },
  {
    id: 4,
    title: "FM Synth",
    content: "Frequency modulation",
    instrumentKey: "fm-synth",
  },
  {
    id: 5,
    title: "Wavetable Synth",
    content: "Advanced digital audio synthesis",
    instrumentKey: "wavetable-synth",
  },
  {
    id: 6,
    title: "Drum Machine",
    content: "Default and custom drum sets",
    instrumentKey: "drum-machine",
  },
  {
    id: 7,
    title: "Sampler",
    content: "Upload and manipulate your own audio clips",
    instrumentKey: "sampler",
  },
  {
    id: 8,
    title: "Additive Synth",
    content: "Combine waveforms to create unique sounds",
    instrumentKey: "additive-synth",
  },
  {
    id: 9,
    title: "Modular Synth",
    content: "Design your own custom synth",
    instrumentKey: "modular-synth",
  },
];

export default function Page() {
  return (
    <main className="min-h-[calc(100vh-3rem)] p-3 sm:p-5">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-4 border-b border-border pb-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-primary">
            Sound library
          </p>
          <h1 className="mt-1 text-xl font-semibold">Instruments</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Explore sounds and shape an instrument for your track.
          </p>
        </header>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((tile) => (
          <Link
            href={`/instruments/${tile.instrumentKey}`}
            key={tile.id}
            className="group min-h-20 rounded border border-border bg-card px-3 py-2.5 transition-colors hover:border-primary/60 hover:bg-muted/50"
          >
            <h2 className="text-xs font-semibold group-hover:text-primary">
              {tile.title}
            </h2>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              {tile.content}
            </p>
          </Link>
        ))}
        </div>
      </div>
    </main>
  );
}
