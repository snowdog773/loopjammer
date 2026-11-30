"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { getInstrumentLabel } from "@/lib/daw/instruments";
import type { Track } from "@/lib/daw/projectModel";

interface TrackRowProps {
  track: Track;
  bars: number;
  ticksPerBar: number;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onUpdate: (track: Track) => Promise<boolean>;
}

export function TrackRow({
  track,
  bars,
  ticksPerBar,
  disabled,
  onEdit,
  onRemove,
  onUpdate,
}: TrackRowProps) {
  const [volumeDb, setVolumeDb] = useState(track.volumeDb);
  const [pan, setPan] = useState(track.pan);

  useEffect(() => setVolumeDb(track.volumeDb), [track.volumeDb]);
  useEffect(() => setPan(track.pan), [track.pan]);

  const totalTicks = ticksPerBar * bars;
  const commitVolume = async (value: number) => {
    const saved = await onUpdate({ ...track, volumeDb: value });
    if (!saved) {
      setVolumeDb(track.volumeDb);
    }
  };
  const commitPan = async (value: number) => {
    const saved = await onUpdate({ ...track, pan: value });
    if (!saved) {
      setPan(track.pan);
    }
  };

  return (
    <div className="flex min-w-[920px] border-b border-border bg-card last:border-b-0">
      <section className="w-72 shrink-0 border-r border-border p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold">{track.name}</h3>
            <p className="truncate text-xs text-muted-foreground">
              {getInstrumentLabel(track.instrument.type)} · {track.events.length}{" "}
              {track.events.length === 1 ? "note" : "notes"}
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Edit ${track.name}`}
              onClick={onEdit}
              disabled={disabled}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Remove ${track.name}`}
              onClick={onRemove}
              disabled={disabled}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={track.muted ? "destructive" : "outline"}
            className="h-7 flex-1"
            aria-pressed={track.muted}
            onClick={() =>
              void onUpdate({ ...track, muted: !track.muted })
            }
            disabled={disabled}
          >
            Mute
          </Button>
          <Button
            type="button"
            size="sm"
            variant={track.solo ? "default" : "outline"}
            className="h-7 flex-1"
            aria-pressed={track.solo}
            onClick={() =>
              void onUpdate({ ...track, solo: !track.solo })
            }
            disabled={disabled}
          >
            Solo
          </Button>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2">
          <label className="text-xs text-muted-foreground" htmlFor={`volume-${track.id}`}>
            Level
          </label>
          <span className="text-xs tabular-nums">
            {volumeDb <= -96 ? "-∞" : `${volumeDb.toFixed(0)} dB`}
          </span>
          <Slider
            id={`volume-${track.id}`}
            aria-label={`${track.name} level`}
            className="col-span-2"
            value={[volumeDb]}
            min={-96}
            max={6}
            step={1}
            onValueChange={(values) => setVolumeDb(values[0])}
            onValueCommit={(values) => void commitVolume(values[0])}
            disabled={disabled}
          />

          <label className="text-xs text-muted-foreground" htmlFor={`pan-${track.id}`}>
            Pan
          </label>
          <span className="text-xs tabular-nums">
            {pan === 0 ? "C" : `${pan < 0 ? "L" : "R"}${Math.round(Math.abs(pan) * 100)}`}
          </span>
          <Slider
            id={`pan-${track.id}`}
            aria-label={`${track.name} pan`}
            className="col-span-2"
            value={[pan]}
            min={-1}
            max={1}
            step={0.01}
            onValueChange={(values) => setPan(values[0])}
            onValueCommit={(values) => void commitPan(values[0])}
            disabled={disabled}
          />
        </div>
      </section>

      <div
        className="relative min-h-36 flex-1 overflow-hidden bg-background"
        aria-label={`${track.name} arrangement lane`}
      >
        <div
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${bars}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: bars }, (_, index) => (
            <div
              key={index}
              className="border-r border-border/70 last:border-r-0"
            />
          ))}
        </div>
        {track.events.map((event) => {
          const left = (event.startTick / totalTicks) * 100;
          const width = Math.max((event.durationTicks / totalTicks) * 100, 1);
          return (
            <div
              key={event.id}
              className="absolute top-8 h-8 overflow-hidden rounded border border-primary/40 bg-primary/20 px-1 text-[10px] leading-7 text-primary"
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`MIDI note ${event.note}, velocity ${event.velocity}`}
            >
              {event.note}
            </div>
          );
        })}
        {track.events.length === 0 && (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground/70">
            Empty track
          </span>
        )}
      </div>
    </div>
  );
}
