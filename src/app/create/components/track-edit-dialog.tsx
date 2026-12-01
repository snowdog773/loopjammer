"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import {
  DAW_INSTRUMENTS,
  createInstrumentInstance,
  type DawInstrumentType,
} from "@/lib/daw/instruments";
import type { Track } from "@/lib/daw/projectModel";
import { StudioDialog } from "./studio-dialog";

interface TrackEditDialogProps {
  track: Track;
  open: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (track: Track) => Promise<boolean>;
}

const envelopeParameters = [
  { key: "attack", label: "Attack", max: 5 },
  { key: "decay", label: "Decay", max: 5 },
  { key: "sustain", label: "Sustain", max: 1 },
  { key: "release", label: "Release", max: 5 },
] as const;

export function TrackEditDialog({
  track,
  open,
  error,
  onOpenChange,
  onSave,
}: TrackEditDialogProps) {
  const [draft, setDraft] = useState<Track>(() => ({
    ...track,
    instrument: {
      ...track.instrument,
      parameters: { ...track.instrument.parameters },
    },
  }));

  const updateParameter = (key: string, value: number) => {
    setDraft((current) => ({
      ...current,
      instrument: {
        ...current.instrument,
        parameters: {
          ...current.instrument.parameters,
          [key]: value,
        },
      },
    }));
  };

  const handleInstrumentChange = (type: DawInstrumentType) => {
    setDraft((current) => ({
      ...current,
      instrument: createInstrumentInstance(type, nanoid()),
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await onSave(draft);
    if (saved) {
      onOpenChange(false);
    }
  };

  return (
    <StudioDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Track settings"
      description="Choose the instrument and shape its sound."
    >
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
        <div className="grid gap-4 overflow-y-auto p-4">
            <label className="grid gap-2 text-sm font-medium">
              Track name
              <input
                className="h-8 rounded border border-input bg-background px-2.5 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                autoFocus
                maxLength={80}
                required
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Instrument
              <select
                className="h-8 rounded border border-input bg-background px-2.5 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                value={draft.instrument.type}
                onChange={(event) =>
                  handleInstrumentChange(event.target.value as DawInstrumentType)
                }
              >
                {DAW_INSTRUMENTS.map((instrument) => (
                  <option key={instrument.type} value={instrument.type}>
                    {instrument.label}
                  </option>
                ))}
              </select>
            </label>

            <section className="space-y-2 border-t border-border pt-3">
              <div>
                <h3 className="text-xs font-semibold tracking-wide">ENVELOPE · ADSR</h3>
                <p className="text-xs text-muted-foreground">
                  Shape how each note starts and fades.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {envelopeParameters.map(({ key, label, max }) => {
                  const value = Number(
                    draft.instrument.parameters[key] ??
                      DAW_INSTRUMENTS[0].parameters[key]
                  );
                  return (
                    <label key={key} className="grid gap-1.5 text-xs">
                      <span className="flex items-center justify-between text-muted-foreground">
                        {label}
                        <span className="tabular-nums text-foreground">
                          {value.toFixed(2)}
                        </span>
                      </span>
                      <input
                        className="h-8 w-full rounded border border-input bg-background px-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        type="number"
                        min={0}
                        max={max}
                        step={0.01}
                        value={value}
                        onChange={(event) =>
                          updateParameter(key, Number(event.target.value))
                        }
                      />
                    </label>
                  );
                })}
              </div>
            </section>
        </div>

        {error && (
          <p className="px-4 pb-2 text-xs text-destructive" role="alert">
            {error}
          </p>
        )}

        <footer className="flex justify-end gap-2 border-t border-border px-4 py-3">
            <button
              type="button"
              className="h-8 rounded border border-border px-3 text-xs font-medium text-muted-foreground hover:bg-muted"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-8 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
              disabled={!draft.name.trim()}
            >
              Apply
            </button>
        </footer>
      </form>
    </StudioDialog>
  );
}
