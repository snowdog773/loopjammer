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

const TrackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  instrument: InstrumentInstanceSchema,
  effects: z.array(EffectInstanceSchema),
  events: z.array(NoteEventSchema),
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
export type Track = z.infer<typeof TrackSchema>;
export type ProjectDocument = z.infer<typeof ProjectDocumentSchema>;
export type ProjectBranch = z.infer<typeof ProjectBranchSchema>;
export type ProjectRevision = z.infer<typeof ProjectRevisionSchema>;
