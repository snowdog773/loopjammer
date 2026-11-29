"use client";
import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

  const [envelope, setEnvelope] = useState({
    attack: 0.1,

    release: 0.5,
  });

  const instrument = instruments.get("audition") || null;
  console.log("Current Instrument:", instrument);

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

  // --- Debounced update ---
  // const updateTimeouts = useRef<{ [key: string]: NodeJS.Timeout }>({});

  const scheduleUpdate = (param: string, value: any) => {
    if (instrument) {
      // if (updateTimeouts.current[param]) {
      //   clearTimeout(updateTimeouts.current[param]);
      // }
      // updateTimeouts.current[param] = setTimeout(() => {
      updateInstrument("audition", param, value);
      // delete updateTimeouts.current[param];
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

  const adsrValues = [
    { control: "attack", min: 0, max: 5, step: 0.01 },

    { control: "release", min: 0, max: 5, step: 0.01 },
  ] as const;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="max-w-4xl w-full">
        <Card>
          <CardContent>
            <CardTitle className="mb-6 text-2xl font-semibold">Piano</CardTitle>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-6">
              {/* Envelope Section */}
              <section>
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
            </div>

            {/* Buttons */}
            <div className="flex gap-4 justify-center">
              <Button onClick={handlePlay}>Test Tone</Button>
              <Button onClick={handleArpeggio}>Start Arpeggio</Button>
              <Button onClick={stopPlayback} variant="destructive">
                Stop Playback
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
