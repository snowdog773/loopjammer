"use client";

import { useEffect, useState } from "react";
import { getInstrumentLabel } from "@/lib/daw/instruments";
import type { Track } from "@/lib/daw/projectModel";

interface TrackRowProps {
  track: Track;
  bars: number;
  ticksPerBar: number;
  disabled: boolean;
  onEdit: () => void;
  onEditNotes: () => void;
  onRemove: () => void;
  onUpdate: (track: Track) => Promise<boolean>;
}

const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

function formatNote(note: number): string {
  return `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`;
}

export function TrackRow({
  track,
  bars,
  ticksPerBar,
  disabled,
  onEdit,
  onEditNotes,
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
    <div className="grid min-h-28 grid-cols-[minmax(0,15rem)_minmax(0,1fr)] border-b border-border bg-card last:border-b-0">
      <section className="min-w-0 border-r border-border p-2.5">
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0">
            <h3 className="truncate text-xs font-semibold">{track.name}</h3>
            <p className="truncate text-[10px] text-muted-foreground">
              {getInstrumentLabel(track.instrument.type)} · {track.events.length}{" "}
              {track.events.length === 1 ? "note" : "notes"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              className="h-6 rounded border border-border px-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary disabled:opacity-40"
              aria-label={`Edit notes for ${track.name}`}
              onClick={onEditNotes}
              disabled={disabled}
            >
              Notes
            </button>
            <button
              type="button"
              className="grid size-6 place-items-center rounded text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              aria-label={`Edit ${track.name}`}
              onClick={onEdit}
              disabled={disabled}
            >
              <span aria-hidden="true">···</span>
            </button>
            <button
              type="button"
              className="grid size-6 place-items-center rounded text-xs text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
              aria-label={`Remove ${track.name}`}
              onClick={onRemove}
              disabled={disabled}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        </div>

        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            className={`h-6 flex-1 rounded border text-[10px] font-semibold transition-colors disabled:opacity-40 ${
              track.muted
                ? "border-destructive/50 bg-destructive/15 text-destructive"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
            aria-pressed={track.muted}
            aria-label={`Mute ${track.name}`}
            onClick={() =>
              void onUpdate({ ...track, muted: !track.muted })
            }
            disabled={disabled}
          >
            M
          </button>
          <button
            type="button"
            className={`h-6 flex-1 rounded border text-[10px] font-semibold transition-colors disabled:opacity-40 ${
              track.solo
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
            aria-pressed={track.solo}
            aria-label={`Solo ${track.name}`}
            onClick={() =>
              void onUpdate({
                ...track,
                solo: !track.solo,
                muted: track.solo ? track.muted : false,
              })
            }
            disabled={disabled}
          >
            S
          </button>
        </div>

        <div className="mt-2 grid grid-cols-[2.25rem_minmax(0,1fr)_2.5rem] items-center gap-x-1.5 gap-y-1">
          <label className="text-[9px] text-muted-foreground" htmlFor={`volume-${track.id}`}>
            VOL
          </label>
          <input
            id={`volume-${track.id}`}
            aria-label={`${track.name} level`}
            className="h-3 w-full cursor-pointer accent-primary"
            type="range"
            value={volumeDb}
            min={-96}
            max={6}
            step={1}
            onChange={(event) => setVolumeDb(Number(event.target.value))}
            onPointerUp={(event) =>
              void commitVolume(Number(event.currentTarget.value))
            }
            onKeyUp={(event) =>
              void commitVolume(Number(event.currentTarget.value))
            }
            onBlur={() => {
              if (volumeDb !== track.volumeDb) void commitVolume(volumeDb);
            }}
            disabled={disabled}
          />
          <span className="text-right text-[9px] tabular-nums text-muted-foreground">
            {volumeDb <= -96 ? "-∞" : `${volumeDb.toFixed(0)} dB`}
          </span>

          <label className="text-[9px] text-muted-foreground" htmlFor={`pan-${track.id}`}>
            PAN
          </label>
          <input
            id={`pan-${track.id}`}
            aria-label={`${track.name} pan`}
            className="h-3 w-full cursor-pointer accent-primary"
            type="range"
            value={pan}
            min={-1}
            max={1}
            step={0.01}
            onChange={(event) => setPan(Number(event.target.value))}
            onPointerUp={(event) =>
              void commitPan(Number(event.currentTarget.value))
            }
            onKeyUp={(event) =>
              void commitPan(Number(event.currentTarget.value))
            }
            onBlur={() => {
              if (pan !== track.pan) void commitPan(pan);
            }}
            disabled={disabled}
          />
          <span className="text-right text-[9px] tabular-nums text-muted-foreground">
            {pan === 0 ? "C" : `${pan < 0 ? "L" : "R"}${Math.round(Math.abs(pan) * 100)}`}
          </span>
        </div>
      </section>

      <div
        className="relative min-h-28 min-w-[34rem] overflow-hidden bg-background"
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
              className="absolute top-7 h-6 overflow-hidden rounded-sm border border-primary/40 bg-primary/20 px-1 text-[9px] leading-5 text-primary"
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`${formatNote(event.note)}, velocity ${event.velocity}`}
            >
              {formatNote(event.note)}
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
