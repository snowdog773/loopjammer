import { z } from "zod";

export const PROJECT_FORMAT_VERSION = 1;
export const TICKS_PER_QUARTER_NOTE = 960;

const ParameterValueSchema = z.union([
  z.number().finite(),
  z.string(),
  z.boolean(),
]);

const InstrumentInstanceSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  parameters: z.record(z.string(), ParameterValueSchema),
});

const EffectInstanceSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  enabled: z.boolean(),
  parameters: z.record(z.string(), ParameterValueSchema),
});

const NoteEventSchema = z.object({
  id: z.string().min(1),
  note: z.number().int().min(0).max(127),
  velocity: z.number().int().min(0).max(127),
  startTick: z.number().int().nonnegative(),
  durationTicks: z.number().int().positive(),
});

const TrackClipSchema = z
  .object({
    id: z.string().min(1),
    startTick: z.number().int().nonnegative(),
    endTick: z.number().int().positive(),
    eventIds: z.array(z.string().min(1)),
  })
  .refine((clip) => clip.endTick > clip.startTick);

const TrackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  instrument: InstrumentInstanceSchema,
  effects: z.array(EffectInstanceSchema),
  events: z.array(NoteEventSchema),
  clips: z.array(TrackClipSchema).optional(),
  volumeDb: z.number().finite().min(-96).max(6),
  pan: z.number().finite().min(-1).max(1),
  muted: z.boolean(),
  solo: z.boolean(),
});

export const ProjectDocumentSchema = z.object({
  formatVersion: z.literal(PROJECT_FORMAT_VERSION),
  title: z.string().min(1),
  tempoBpm: z.number().finite().positive(),
  timeSignature: z.object({
    numerator: z.number().int().positive(),
    denominator: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(4),
      z.literal(8),
      z.literal(16),
      z.literal(32),
    ]),
  }),
  tracks: z.array(TrackSchema),
});

export const ProjectBranchSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  name: z.string().min(1),
  headRevisionId: z.string().min(1).nullable(),
});

export const ProjectRevisionSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  branchId: z.string().min(1),
  parentRevisionIds: z.array(z.string().min(1)),
  authorId: z.string().min(1),
  createdAt: z.string(),
  snapshot: ProjectDocumentSchema,
});

export type InstrumentInstance = z.infer<typeof InstrumentInstanceSchema>;
export type EffectInstance = z.infer<typeof EffectInstanceSchema>;
export type NoteEvent = z.infer<typeof NoteEventSchema>;
export interface TickRange {
  startTick: number;
  endTick: number;
}
export type TrackClip = z.infer<typeof TrackClipSchema>;
export type Track = z.infer<typeof TrackSchema>;
export type ProjectDocument = z.infer<typeof ProjectDocumentSchema>;
export type ProjectBranch = z.infer<typeof ProjectBranchSchema>;
export type ProjectRevision = z.infer<typeof ProjectRevisionSchema>;

export function getTrackClips(track: Track, ticksPerBar: number): TrackClip[] {
  const clips = track.clips ?? [];
  if (ticksPerBar <= 0) return clips;

  const assignedEventIds = new Set(clips.flatMap((clip) => clip.eventIds));
  const unassignedEvents = track.events.filter(
    (event) => !assignedEventIds.has(event.id)
  );
  if (unassignedEvents.length === 0) return clips;

  const firstEventTick = unassignedEvents.reduce(
    (first, event) => Math.min(first, event.startTick),
    Number.POSITIVE_INFINITY
  );
  const lastEventTick = unassignedEvents.reduce(
    (last, event) => Math.max(last, event.startTick + event.durationTicks),
    0
  );
  const startTick = Math.floor(firstEventTick / ticksPerBar) * ticksPerBar;
  const endTick = Math.max(
    startTick + ticksPerBar,
    Math.ceil(lastEventTick / ticksPerBar) * ticksPerBar
  );

  return [
    ...clips,
    {
      id: `legacy-${track.id}`,
      startTick,
      endTick,
      eventIds: unassignedEvents.map((event) => event.id),
    },
  ];
}

export function getSongEndTick(song: ProjectDocument): number {
  const ticksPerBar =
    (TICKS_PER_QUARTER_NOTE * 4 * song.timeSignature.numerator) /
    song.timeSignature.denominator;
  return song.tracks.reduce(
    (songEnd, track) =>
      getTrackClips(track, ticksPerBar).reduce(
        (trackEnd, clip) => Math.max(trackEnd, clip.endTick),
        songEnd
      ),
    0
  );
}
