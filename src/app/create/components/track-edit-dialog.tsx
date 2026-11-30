"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  DAW_INSTRUMENTS,
  createInstrumentInstance,
  type DawInstrumentType,
} from "@/lib/daw/instruments";
import type { Track } from "@/lib/daw/projectModel";

interface TrackEditDialogProps {
  track: Track;
  open: boolean;
  saving: boolean;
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
  saving,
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <DialogHeader>
            <DialogTitle>Edit track</DialogTitle>
            <DialogDescription>
              Changes are saved as a new project revision.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5">
            <label className="grid gap-2 text-sm font-medium">
              Track name
              <Input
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
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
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

            <section className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold">Envelope (ADSR)</h3>
                <p className="text-xs text-muted-foreground">
                  Shape how each note starts and fades.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {envelopeParameters.map(({ key, label, max }) => {
                  const value = Number(
                    draft.instrument.parameters[key] ??
                      DAW_INSTRUMENTS[0].parameters[key]
                  );
                  return (
                    <label key={key} className="grid gap-2 text-sm">
                      <span className="flex items-center justify-between">
                        {label}
                        <span className="text-muted-foreground">
                          {value.toFixed(2)}
                        </span>
                      </span>
                      <Input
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
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !draft.name.trim()}>
              {saving ? "Saving…" : "Save track"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
