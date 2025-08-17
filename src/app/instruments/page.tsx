"use client";

import { Card, CardContent, CardTitle } from "@/components/ui/card";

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
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-3xl p-6">
        {tiles.map((tile) => (
          <a href={`instruments/${tile.instrumentKey}`} key={tile.id}>
            <Card>
              <CardContent>
                <CardTitle>{tile.title}</CardTitle>
                <div className="mt-2 text-muted-foreground">{tile.content}</div>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
    </main>
  );
}
