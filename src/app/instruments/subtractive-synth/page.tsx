"use client";
import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
    engine,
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
  console.log("Current Instrument:", instrument);

  const handlePlay = () => {
    if (!instrument) {
      createInstrument("subtractive-synth", {
        ...envelope,
        id: "audition",
        oscillatorType: oscillator.oscillatorType,
        detune: oscillator.detune,
        filterType: filter.filterType,
        filterFrequency: filter.filterFrequency,
        filterResonance: filter.filterResonance,
      });
    }
    playNote("C4", "audition");
  };

  const handleArpeggio = () => {
    if (!instrument) {
      createInstrument("subtractive-synth", {
        ...envelope,
        id: "audition",
        oscillatorType: oscillator.oscillatorType,
        detune: oscillator.detune,
        filterType: filter.filterType,
        filterFrequency: filter.filterFrequency,
        filterResonance: filter.filterResonance,
      });
    }
    startArpeggio("audition");
  };

  // --- Throttled update ---
  const lastUpdateTimes = useRef<{ [key: string]: number }>({});

  const scheduleUpdate = (param: string, value: any) => {
    if (!instrument) return;

    const now = performance.now();
    const last = lastUpdateTimes.current[param] || 0;

    // Only allow update if enough time passed
    if (now - last > 100) {
      updateInstrument("audition", param, value);
      lastUpdateTimes.current[param] = now;
    }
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
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="max-w-4xl w-full">
        <Card>
          <CardContent>
            <CardTitle className="mb-6 text-2xl font-semibold">
              Subtractive Synth
            </CardTitle>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-6">
              {/* Oscillator Section */}
              <section>
                <h3 className="font-semibold mb-4 text-lg border-b pb-2">
                  Oscillator
                </h3>
                <label className="block mb-4">
                  Waveform:
                  <select
                    className="ml-2 rounded border px-2 py-1 w-full mt-1"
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
                <label className="block">
                  Detune (cents):
                  <input
                    type="range"
                    min={-1200}
                    max={1200}
                    value={oscillator.detune}
                    onChange={(e) =>
                      handleOscillatorChange("detune", Number(e.target.value))
                    }
                    className="w-full mt-1"
                  />
                  <span className="text-sm">{oscillator.detune}</span>
                </label>
              </section>

              {/* Envelope Section */}
              <section>
                <h3 className="font-semibold mb-4 text-lg border-b pb-2">
                  Envelope (ADSR)
                </h3>
                {adsrValues.map((param) => (
                  <label key={param.control} className="block mb-4">
                    {param.control.charAt(0).toUpperCase() +
                      param.control.slice(1)}
                    :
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
                      className="ml-2 w-24 inline-block align-middle"
                    />
                    <span className="ml-1">s</span>
                  </label>
                ))}
              </section>

              {/* Filter Section */}
              <section>
                <h3 className="font-semibold mb-4 text-lg border-b pb-2">
                  Filter
                </h3>
                <label className="block mb-4">
                  Type:
                  <select
                    className="ml-2 rounded border px-2 py-1 w-full mt-1"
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
                <label className="block mb-4">
                  Frequency (Hz):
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
                    className="w-full mt-1"
                  />
                  <span className="text-sm">
                    {Math.round(filter.filterFrequency)} Hz
                  </span>
                </label>
                <label className="block">
                  Resonance (Q):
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
                    className="w-full mt-1"
                  />
                  <span className="text-sm">
                    {filter.filterResonance.toFixed(1)}
                  </span>
                </label>
              </section>
            </div>

            {/* Buttons */}
            <div className="flex gap-4 justify-center">
              <Button onClick={handlePlay}>Test Tone</Button>
              <Button onClick={handleArpeggio}>Start Arpeggio</Button>
              <Button onClick={stopPlayback} variant="destructive">
                Stop Playback
              </Button>
            </div>
            {instrument?.id === "audition" && (
              <Keyboard startOctave={3} endOctave={4} instrumentId="audition" />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
