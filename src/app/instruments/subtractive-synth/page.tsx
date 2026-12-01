"use client";
import { useState } from "react";
import Keyboard from "@/components/keyboard";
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

  const [oscillator, setOscillator] = useState({
    oscillatorType: "sine",
    detune: 0,
  });

  const [envelope, setEnvelope] = useState({
    attack: 0.1,
    decay: 0.5,
    sustain: 0.7,
    release: 0.5,
  });

  const [filter, setFilter] = useState({
    filterType: "lowpass",
    filterFrequency: 1000,
    filterResonance: 1,
  });

  const instrument = instruments.get("audition") || null;

  const handlePlay = async () => {
    if (!instrument) {
      await createInstrument("subtractive-synth", {
        ...envelope,
        id: "audition",
        oscillatorType: oscillator.oscillatorType,
        detune: oscillator.detune,
        filterType: filter.filterType,
        filterFrequency: filter.filterFrequency,
        filterResonance: filter.filterResonance,
      });
    }
    await playNote("C4", "audition");
  };

  const handleArpeggio = async () => {
    if (!instrument) {
      await createInstrument("subtractive-synth", {
        ...envelope,
        id: "audition",
        oscillatorType: oscillator.oscillatorType,
        detune: oscillator.detune,
        filterType: filter.filterType,
        filterFrequency: filter.filterFrequency,
        filterResonance: filter.filterResonance,
      });
    }
    await startArpeggio("audition");
  };

  const scheduleUpdate = (param: string, value: any) => {
    if (!instrument) return;
    updateInstrument("audition", param, value);
  };

  // ADSR slider change handler
  const handleEnvelopeChange = (
    param: keyof typeof envelope,
    value: number
  ) => {
    setEnvelope((prev) => ({ ...prev, [param]: value }));
    scheduleUpdate(param, value);
  };

  // Oscillator change handler
  const handleOscillatorChange = (
    param: keyof typeof oscillator,
    value: any
  ) => {
    setOscillator((prev) => ({ ...prev, [param]: value }));
    scheduleUpdate(param, value);
  };

  // Filter change handler
  const handleFilterChange = (param: keyof typeof filter, value: any) => {
    setFilter((prev) => ({ ...prev, [param]: value }));

    scheduleUpdate(param, value);
  };

  const adsrValues = [
    { control: "attack", min: 0, max: 5, step: 0.01 },
    { control: "decay", min: 0, max: 5, step: 0.01 },
    { control: "sustain", min: 0, max: 1, step: 0.01 },
    { control: "release", min: 0, max: 5, step: 0.01 },
  ] as const;

  return (
    <main className="min-h-[calc(100vh-3rem)] p-3 sm:p-5">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-4 border-b border-border pb-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-primary">
            Instrument editor
          </p>
          <h1 className="mt-1 text-xl font-semibold">Subtractive Synth</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Shape the tone, envelope, and filter for your sound.
          </p>
        </header>
        <section className="rounded border border-border bg-card p-3 sm:p-4">

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Oscillator Section */}
              <section className="space-y-3 rounded border border-border p-3">
                <h2 className="border-b border-border pb-2 text-[10px] font-semibold uppercase tracking-wide">
                  Oscillator
                </h2>
                <label className="block text-[10px] text-muted-foreground">
                  Waveform
                  <select
                    className="mt-1 h-7 w-full rounded border border-input bg-background px-2 text-xs text-foreground outline-none focus:border-primary"
                    value={oscillator.oscillatorType}
                    onChange={(e) =>
                      handleOscillatorChange("oscillatorType", e.target.value)
                    }
                  >
                    <option value="sine">Sine</option>
                    <option value="square">Square</option>
                    <option value="triangle">Triangle</option>
                    <option value="sawtooth">Sawtooth</option>
                  </select>
                </label>
                <label className="block text-[10px] text-muted-foreground">
                  Detune · cents
                  <input
                    type="range"
                    min={-1200}
                    max={1200}
                    value={oscillator.detune}
                    onChange={(e) =>
                      handleOscillatorChange("detune", Number(e.target.value))
                    }
                    className="mt-1 h-3 w-full accent-primary"
                  />
                  <span className="block text-right text-[10px] tabular-nums text-foreground">
                    {oscillator.detune}
                  </span>
                </label>
              </section>

              {/* Envelope Section */}
              <section className="space-y-3 rounded border border-border p-3">
                <h2 className="border-b border-border pb-2 text-[10px] font-semibold uppercase tracking-wide">
                  Envelope (ADSR)
                </h2>
                {adsrValues.map((param) => (
                  <label key={param.control} className="grid gap-1 text-[10px] text-muted-foreground">
                    <span className="flex justify-between">
                      {param.control.charAt(0).toUpperCase() +
                        param.control.slice(1)}
                      <span className="tabular-nums text-foreground">
                        {envelope[param.control].toFixed(2)}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={envelope[param.control]}
                      onChange={(e) =>
                        handleEnvelopeChange(
                          param.control,
                          Number(e.target.value)
                        )
                      }
                      className="h-3 w-full accent-primary"
                    />
                  </label>
                ))}
              </section>

              {/* Filter Section */}
              <section className="space-y-3 rounded border border-border p-3">
                <h2 className="border-b border-border pb-2 text-[10px] font-semibold uppercase tracking-wide">
                  Filter
                </h2>
                <label className="block text-[10px] text-muted-foreground">
                  Type
                  <select
                    className="mt-1 h-7 w-full rounded border border-input bg-background px-2 text-xs text-foreground outline-none focus:border-primary"
                    value={filter.filterType}
                    onChange={(e) =>
                      handleFilterChange("filterType", e.target.value)
                    }
                  >
                    <option value="lowpass">Lowpass</option>
                    <option value="highpass">Highpass</option>
                    <option value="bandpass">Bandpass</option>
                    <option value="notch">Notch</option>
                  </select>
                </label>
                <label className="block text-[10px] text-muted-foreground">
                  Frequency · Hz
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.001}
                    value={logRangeToSlider(filter.filterFrequency, 20, 20000)}
                    onChange={(e) => {
                      const sliderVal = Number(e.target.value);
                      const freq = sliderToLogRange(sliderVal, 20, 20000);
                      handleFilterChange("filterFrequency", freq);
                    }}
                    className="mt-1 h-3 w-full accent-primary"
                  />
                  <span className="block text-right text-[10px] tabular-nums text-foreground">
                    {Math.round(filter.filterFrequency)} Hz
                  </span>
                </label>
                <label className="block text-[10px] text-muted-foreground">
                  Resonance · Q
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.001}
                    value={logRangeToSlider(filter.filterResonance, 0.5, 12)}
                    onChange={(e) => {
                      const sliderVal = Number(e.target.value);
                      const freq = sliderToLogRange(sliderVal, 0.5, 12);
                      handleFilterChange("filterResonance", freq);
                    }}
                    className="mt-1 h-3 w-full accent-primary"
                  />
                  <span className="block text-right text-[10px] tabular-nums text-foreground">
                    {filter.filterResonance.toFixed(1)}
                  </span>
                </label>
              </section>
            </div>

            {/* Buttons */}
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
              <button
                className="h-7 rounded bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground hover:bg-primary/90"
                onClick={handlePlay}
              >
                Test tone
              </button>
              <button
                className="h-7 rounded border border-border px-2.5 text-[10px] font-medium text-foreground hover:bg-muted"
                onClick={handleArpeggio}
              >
                Arpeggio
              </button>
              <button
                className="h-7 rounded border border-destructive/40 px-2.5 text-[10px] font-medium text-destructive hover:bg-destructive/10"
                onClick={stopPlayback}
              >
                Stop Playback
              </button>
            </div>
            {instrument?.id === "audition" && (
              <div className="mt-3 overflow-x-auto">
                <Keyboard startOctave={3} endOctave={4} instrumentId="audition" />
              </div>
            )}
        </section>
      </div>
    </main>
  );
}
