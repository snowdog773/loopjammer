import type { InstrumentInstance } from "./projectModel";

export const DAW_INSTRUMENTS = [
  {
    type: "subtractive-synth",
    label: "Subtractive Synth",
    description: "A subtractive synth with oscillator, filter, and envelope controls.",
    parameters: {
      attack: 0.1,
      decay: 0.1,
      sustain: 0.5,
      release: 1,
      oscillatorType: "sawtooth",
      filterType: "lowpass",
      filterFrequency: 1000,
      filterResonance: 1,
    },
  },
  {
    type: "fm-synth",
    label: "FM Synth",
    description: "A bright, expressive frequency-modulation synthesizer.",
    parameters: {
      attack: 0.1,
      decay: 0.1,
      sustain: 0.5,
      release: 1,
    },
  },
] as const;

export type DawInstrumentType = (typeof DAW_INSTRUMENTS)[number]["type"];

export function getInstrumentLabel(type: string): string {
  return (
    DAW_INSTRUMENTS.find((instrument) => instrument.type === type)?.label ??
    type
  );
}

export function createInstrumentInstance(
  type: DawInstrumentType,
  id: string
): InstrumentInstance {
  const definition = DAW_INSTRUMENTS.find(
    (instrument) => instrument.type === type
  );
  if (!definition) {
    throw new Error(`Unsupported DAW instrument type: ${type}`);
  }

  return {
    id,
    type,
    parameters: { ...definition.parameters },
  };
}
