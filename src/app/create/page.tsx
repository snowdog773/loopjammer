"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { nanoid } from "nanoid";
import {
  DAW_INSTRUMENTS,
  createInstrumentInstance,
  type DawInstrumentType,
} from "@/lib/daw/instruments";
import {
  DAW_BRANCH_HEAD,
  DAW_PROJECT_BRANCHES,
  CREATE_DAW_PROJECT,
  MY_DAW_PROJECTS,
  SAVE_DAW_REVISION,
  type DawBranch,
  type DawProjectSummary,
  type DawRevision,
} from "@/lib/daw/operations";
import {
  getSongEndTick,
  PROJECT_FORMAT_VERSION,
  TICKS_PER_QUARTER_NOTE,
  type ProjectDocument,
  type TickRange,
  type Track,
  type TrackClip,
} from "@/lib/daw/projectModel";
import { TrackEditDialog } from "./components/track-edit-dialog";
import { NoteTimelineDialog } from "./components/note-timeline-dialog";
import { StudioDialog } from "./components/studio-dialog";
import { Transport } from "./components/transport";
import { ArrangementTimeline } from "./components/arrangement-timeline";
import MasterChannelStrip from "@/components/layout/MasterChannelStrip";
import { useAudio } from "@/contexts/AudioContext";

interface MyDawProjectsData {
  myDawProjects: DawProjectSummary[];
}

interface DawProjectBranchesData {
  dawProjectBranches: DawBranch[];
}

interface DawBranchHeadData {
  dawBranchHead: DawRevision | null;
}

interface CreateDawProjectData {
  createDawProject: DawProjectSummary;
}

interface SaveDawRevisionData {
  saveDawRevision: DawRevision;
}

const primaryActionClass =
  "h-7 rounded bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryActionClass =
  "h-7 rounded border border-border px-2.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";
const TIME_SIGNATURE_DENOMINATORS = [1, 2, 4, 8, 16, 32] as const;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

function createEmptyProject(title: string): ProjectDocument {
  return {
    formatVersion: PROJECT_FORMAT_VERSION,
    title,
    tempoBpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    tracks: [],
  };
}

function normalizeSoloTracks(project: ProjectDocument): ProjectDocument {
  let soloTrackFound = false;
  return {
    ...project,
    tracks: project.tracks.map((track) => {
      if (!track.solo) return track;
      if (soloTrackFound) return { ...track, solo: false };
      soloTrackFound = true;
      return track.muted ? { ...track, muted: false } : track;
    }),
  };
}

export default function CreatePage() {
  const apolloClient = useApolloClient();
  const {
    engine,
    isPlaying,
    seekToTick,
    setLoopRange: applyLoopRange,
  } = useAudio();
  const [projectTitle, setProjectTitle] = useState("Untitled song");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [addTrackDialogOpen, setAddTrackDialogOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [editingNotesTrack, setEditingNotesTrack] = useState<Track | null>(null);
  const [editingNotesStartBar, setEditingNotesStartBar] = useState(0);
  const [editingNotesClip, setEditingNotesClip] = useState<TrackClip | null>(
    null
  );
  const [tempoInput, setTempoInput] = useState("120");
  const [timeSignatureNumeratorInput, setTimeSignatureNumeratorInput] =
    useState("4");
  const [playheadTick, setPlayheadTick] = useState(0);
  const [loopRange, setLoopRange] = useState<TickRange | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [draftSnapshot, setDraftSnapshot] = useState<ProjectDocument | null>(
    null
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const {
    data: projectsData,
    loading: projectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useQuery<MyDawProjectsData>(MY_DAW_PROJECTS, {
    fetchPolicy: "cache-and-network",
  });
  const projects = useMemo(
    () => projectsData?.myDawProjects ?? [],
    [projectsData?.myDawProjects]
  );

  useEffect(() => {
    if (!activeProjectId && projects.length > 0) {
      setActiveProjectId(projects[0].id);
    }
  }, [activeProjectId, projects]);

  const {
    data: branchesData,
    loading: branchesLoading,
    error: branchesError,
    variables: branchQueryVariables,
    refetch: refetchBranches,
  } = useQuery<DawProjectBranchesData>(DAW_PROJECT_BRANCHES, {
    variables: { projectId: activeProjectId ?? "" },
    skip: !activeProjectId,
    fetchPolicy: "cache-and-network",
  });
  const branchesAreCurrent =
    branchQueryVariables?.projectId === activeProjectId;
  const branches = useMemo(
    () =>
      branchesAreCurrent
        ? branchesData?.dawProjectBranches ?? []
        : [],
    [branchesAreCurrent, branchesData?.dawProjectBranches]
  );
  useEffect(() => {
    if (!activeProjectId) {
      setActiveBranchId(null);
      return;
    }
    if (branches.length === 0) {
      setActiveBranchId(null);
      return;
    }
    if (!branches.some((branch) => branch.id === activeBranchId)) {
      setActiveBranchId(
        branches.find((branch) => branch.name === "main")?.id ?? branches[0].id
      );
    }
  }, [activeBranchId, activeProjectId, branches]);

  const {
    data: branchHeadData,
    loading: branchHeadLoading,
    error: branchHeadError,
    variables: branchHeadVariables,
    refetch: refetchBranchHead,
  } = useQuery<DawBranchHeadData>(DAW_BRANCH_HEAD, {
    variables: { branchId: activeBranchId ?? "" },
    skip: !activeBranchId,
    fetchPolicy: "cache-and-network",
  });
  const currentRevision =
    branchHeadVariables?.branchId === activeBranchId
    ? branchHeadData?.dawBranchHead ?? null
    : null;
  const loadedRevisionId = useRef<string | null>(null);
  useEffect(() => {
    if (hasUnsavedChanges) {
      return;
    }
    const revisionId = currentRevision?.id ?? null;
    if (revisionId === loadedRevisionId.current) {
      return;
    }
    loadedRevisionId.current = revisionId;
    const loadedSnapshot = currentRevision?.snapshot ?? null;
    const normalizedSnapshot = loadedSnapshot
      ? normalizeSoloTracks(loadedSnapshot)
      : null;
    setDraftSnapshot(normalizedSnapshot);
    setHasUnsavedChanges(
      loadedSnapshot !== null &&
        JSON.stringify(loadedSnapshot.tracks) !==
          JSON.stringify(normalizedSnapshot?.tracks)
    );
  }, [currentRevision, hasUnsavedChanges]);
  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }
    const preventLeavingWithUnsavedChanges = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", preventLeavingWithUnsavedChanges);
    return () =>
      window.removeEventListener(
        "beforeunload",
        preventLeavingWithUnsavedChanges
      );
  }, [hasUnsavedChanges]);
  const snapshot = draftSnapshot;
  const songTempo = snapshot?.tempoBpm;
  const songTimeSignatureNumerator = snapshot?.timeSignature.numerator;
  const songTimeSignatureDenominator = snapshot?.timeSignature.denominator;
  useEffect(() => {
    if (
      songTempo === undefined ||
      songTimeSignatureNumerator === undefined
    ) {
      return;
    }
    setTempoInput(String(songTempo));
    setTimeSignatureNumeratorInput(String(songTimeSignatureNumerator));
  }, [
    activeProjectId,
    songTempo,
    songTimeSignatureNumerator,
  ]);
  useEffect(() => {
    if (
      songTempo === undefined ||
      songTimeSignatureNumerator === undefined ||
      songTimeSignatureDenominator === undefined ||
      !engine
    ) {
      return;
    }
    engine.transport.bpm.value = songTempo;
    engine.transport.timeSignature = [
      songTimeSignatureNumerator,
      songTimeSignatureDenominator,
    ];
  }, [
    engine,
    songTempo,
    songTimeSignatureDenominator,
    songTimeSignatureNumerator,
  ]);
  const movePlayhead = useCallback(
    (tick: number) => {
      setPlayheadTick(tick);
      seekToTick(tick);
    },
    [seekToTick]
  );
  const changeLoopRange = useCallback(
    (range: TickRange | null) => {
      setLoopRange(range);
      applyLoopRange(range);
    },
    [applyLoopRange]
  );
  const updateDraftSnapshot = (
    update: (current: ProjectDocument) => ProjectDocument
  ) => {
    setDraftSnapshot((current) => (current ? update(current) : current));
    setHasUnsavedChanges(true);
  };
  const commitTempo = () => {
    const tempoBpm = Number(tempoInput);
    if (!Number.isFinite(tempoBpm) || tempoBpm <= 0) {
      setTempoInput(String(snapshot?.tempoBpm ?? 120));
      return;
    }
    if (tempoBpm === snapshot?.tempoBpm) return;
    updateDraftSnapshot((current) => ({ ...current, tempoBpm }));
  };
  const commitTimeSignatureNumerator = () => {
    const numerator = Number(timeSignatureNumeratorInput);
    if (!Number.isInteger(numerator) || numerator <= 0) {
      setTimeSignatureNumeratorInput(
        String(snapshot?.timeSignature.numerator ?? 4)
      );
      return;
    }
    if (numerator === snapshot?.timeSignature.numerator) return;
    updateDraftSnapshot((current) => ({
      ...current,
      timeSignature: { ...current.timeSignature, numerator },
    }));
  };

  useEffect(() => {
    setPlayheadTick(0);
    changeLoopRange(null);
    seekToTick(0);
  }, [activeProjectId, changeLoopRange, seekToTick]);

  const [createDawProject, { loading: creatingProject }] = useMutation<
    CreateDawProjectData,
    { snapshot: ProjectDocument }
  >(CREATE_DAW_PROJECT);
  const [saveDawRevision, { loading: savingRevision }] = useMutation<
    SaveDawRevisionData,
    { branchId: string; snapshot: ProjectDocument; parentRevisionIds: string[] }
  >(SAVE_DAW_REVISION);

  const handleCreateProject = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    const title = projectTitle.trim();
    if (!title) {
      return;
    }
    setApiError(null);
    try {
      const result = await createDawProject({
        variables: { snapshot: createEmptyProject(title) },
      });
      const projectId = result.data?.createDawProject.id;
      if (!projectId) {
        throw new Error("The song could not be created. Please try again.");
      }
      setActiveProjectId(projectId);
      setActiveBranchId(null);
      setDraftSnapshot(null);
      setHasUnsavedChanges(false);
      await refetchProjects();
    } catch (error) {
      setApiError(getErrorMessage(error));
    }
  };

  const saveSong = async (): Promise<boolean> => {
    if (!activeBranchId || !snapshot) {
      setApiError("Choose a song before saving changes.");
      return false;
    }
    setApiError(null);
    try {
      const result = await saveDawRevision({
        variables: {
          branchId: activeBranchId,
          snapshot,
          parentRevisionIds: currentRevision ? [currentRevision.id] : [],
        },
      });
      const revision = result.data?.saveDawRevision;
      if (!revision) {
        throw new Error("The song could not be saved. Please try again.");
      }

      setDraftSnapshot(snapshot);
      setHasUnsavedChanges(false);
      apolloClient.writeQuery<DawBranchHeadData>({
        query: DAW_BRANCH_HEAD,
        variables: { branchId: activeBranchId },
        data: { dawBranchHead: revision },
      });
      return true;
    } catch (error) {
      const message = getErrorMessage(error);
      const isSongConflict = message.includes("Branch head changed");
      setApiError(
        isSongConflict
          ? "A newer version of this song was saved. Your edits are still here; select Save song again to keep them."
          : message
      );
      if (isSongConflict) {
        try {
          await Promise.all([refetchBranchHead(), refetchBranches()]);
        } catch (refreshError) {
          setApiError(
            `Could not check for a newer song version: ${getErrorMessage(
              refreshError
            )}`
          );
        }
      }
      return false;
    }
  };

  const handleAddTrack = async (type: DawInstrumentType) => {
    if (!snapshot) {
      return false;
    }
    const trackId = nanoid();
    const instrument = createInstrumentInstance(type, nanoid());
    updateDraftSnapshot((current) => {
      const nextTrack: Track = {
        id: trackId,
        name: `Track ${current.tracks.length + 1}`,
        instrument,
        effects: [],
        events: [],
        clips: [],
        volumeDb: 0,
        pan: 0,
        muted: false,
        solo: false,
      };
      return { ...current, tracks: [...current.tracks, nextTrack] };
    });
    setAddTrackDialogOpen(false);
    return true;
  };

  const handleUpdateTrack = async (updatedTrack: Track) => {
    if (!snapshot) {
      return false;
    }
    let normalizedTrack = updatedTrack;
    if (updatedTrack.solo && updatedTrack.muted) {
      normalizedTrack = { ...updatedTrack, solo: false };
    } else if (updatedTrack.solo) {
      normalizedTrack = { ...updatedTrack, muted: false };
    } else if (updatedTrack.muted) {
      normalizedTrack = { ...updatedTrack, solo: false };
    }
    updateDraftSnapshot((current) => ({
      ...current,
      tracks: current.tracks.map((track) => {
        if (track.id === normalizedTrack.id) return normalizedTrack;
        if (normalizedTrack.solo && track.solo) {
          return { ...track, solo: false };
        }
        return track;
      }),
    }));
    return true;
  };

  const handleRemoveTrack = async (trackId: string) => {
    if (!snapshot) {
      return;
    }
    updateDraftSnapshot((current) => ({
      ...current,
      tracks: current.tracks.filter((track) => track.id !== trackId),
    }));
  };

  const queryError =
    projectsError?.message ??
    branchesError?.message ??
    branchHeadError?.message ??
    null;
  const displayedError = apiError ?? queryError;
  const isProjectBusy = projectsLoading || creatingProject;
  const isEditorBusy = savingRevision || branchesLoading || branchHeadLoading;
  const ticksPerBar =
    snapshot &&
    (TICKS_PER_QUARTER_NOTE * 4 * snapshot.timeSignature.numerator) /
      snapshot.timeSignature.denominator;
  const bars =
    snapshot && ticksPerBar
      ? Math.max(4, Math.ceil(getSongEndTick(snapshot) / ticksPerBar))
      : 4;

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-[1800px] min-w-0 flex-col gap-4 p-3 sm:p-4">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-primary">
              Music workspace
            </p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight">
              Studio
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Arrange and shape your song.
            </p>
          </div>

          {projects.length > 0 && (
            <div className="flex items-end gap-2">
              <label className="grid gap-1 text-[10px] font-medium text-muted-foreground">
                Song
                <select
                  className="h-7 min-w-40 rounded border border-input bg-card px-2 text-xs text-foreground outline-none focus:border-primary"
                  value={activeProjectId ?? ""}
                  onChange={(event) => {
                    setActiveBranchId(null);
                    setActiveProjectId(event.target.value);
                  }}
                  disabled={
                    projectsLoading ||
                    creatingProject ||
                    isEditorBusy ||
                    hasUnsavedChanges
                  }
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </header>

        {displayedError && (
          <div
            className="rounded border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            role="alert"
          >
            <p className="font-medium">Something went wrong with your song.</p>
            <p className="mt-1 break-words">{displayedError}</p>
          </div>
        )}

        {projectsError ? (
          <section className="mx-auto w-full max-w-xl rounded border border-border bg-card p-5 text-center">
            <h2 className="text-sm font-semibold">Songs could not be loaded</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Check the database connection, then retry.
            </p>
            <button
              type="button"
              className={`${secondaryActionClass} mt-3`}
              onClick={() =>
                void refetchProjects().catch((error) =>
                  setApiError(getErrorMessage(error))
                )
              }
            >
              Retry
            </button>
          </section>
        ) : projectsLoading && projects.length === 0 ? (
          <div className="rounded border border-border bg-card p-6 text-xs text-muted-foreground">
            Loading your songs…
          </div>
        ) : projects.length === 0 ? (
          <section className="mx-auto w-full max-w-xl rounded border border-border bg-card p-5">
            <h2 className="text-base font-semibold">Start a new song</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a song, add instrument tracks, and save your arrangement
              when you are ready.
            </p>
            <form onSubmit={handleCreateProject} className="mt-4 flex gap-2">
              <input
                className="h-8 min-w-0 flex-1 rounded border border-input bg-background px-2.5 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                aria-label="Song name"
                maxLength={120}
                required
                value={projectTitle}
                onChange={(event) => setProjectTitle(event.target.value)}
                placeholder="Song name"
              />
              <button
                className={primaryActionClass}
                type="submit"
                disabled={creatingProject || !projectTitle.trim()}
              >
                {creatingProject ? "Creating…" : "Create song"}
              </button>
            </form>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">
                  {snapshot?.title ?? "Loading song"}
                </h2>
                {snapshot ? (
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
                    <label className="flex items-center gap-1 text-muted-foreground">
                      BPM
                      <input
                        aria-label="Tempo in BPM"
                        className="h-6 w-14 rounded border border-input bg-card px-1.5 text-foreground outline-none focus:border-primary"
                        type="number"
                        min={1}
                        step="any"
                        value={tempoInput}
                        onChange={(event) => setTempoInput(event.target.value)}
                        onBlur={commitTempo}
                        disabled={isEditorBusy}
                      />
                    </label>
                    <label className="flex items-center gap-1 text-muted-foreground">
                      Time
                      <input
                        aria-label="Time signature numerator"
                        className="h-6 w-10 rounded border border-input bg-card px-1.5 text-center text-foreground outline-none focus:border-primary"
                        type="number"
                        min={1}
                        step={1}
                        value={timeSignatureNumeratorInput}
                        onChange={(event) =>
                          setTimeSignatureNumeratorInput(event.target.value)
                        }
                        onBlur={commitTimeSignatureNumerator}
                        disabled={isEditorBusy}
                      />
                      <span className="text-foreground">/</span>
                      <select
                        aria-label="Time signature denominator"
                        className="h-6 rounded border border-input bg-card px-1.5 text-foreground outline-none focus:border-primary"
                        value={snapshot.timeSignature.denominator}
                        onChange={(event) => {
                          const denominator = TIME_SIGNATURE_DENOMINATORS.find(
                            (value) => value === Number(event.target.value)
                          );
                          if (denominator === undefined) return;
                          updateDraftSnapshot((current) => ({
                            ...current,
                            timeSignature: {
                              ...current.timeSignature,
                              denominator,
                            },
                          }));
                        }}
                        disabled={isEditorBusy}
                      >
                        {TIME_SIGNATURE_DENOMINATORS.map((denominator) => (
                          <option key={denominator} value={denominator}>
                            {denominator}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="text-muted-foreground">
                      {snapshot.tracks.length} tracks
                    </span>
                  </div>
                ) : (
                  <p className="text-[10px] text-muted-foreground">
                    Loading your song…
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] text-muted-foreground" aria-live="polite">
                  {savingRevision
                    ? "Saving song…"
                    : hasUnsavedChanges
                      ? "Unsaved changes"
                      : "All changes saved"}
                </span>
                <button
                  type="button"
                  className={secondaryActionClass}
                  onClick={() => void saveSong()}
                  disabled={!hasUnsavedChanges || isEditorBusy}
                >
                  {savingRevision ? "Saving…" : "Save song"}
                </button>
                <button
                  type="button"
                  className={primaryActionClass}
                  onClick={() => setAddTrackDialogOpen(true)}
                  disabled={!snapshot || isEditorBusy}
                >
                  + Add track
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-stretch gap-2">
              <div className="min-w-[19rem] flex-1">
                <Transport
                  song={snapshot}
                  disabled={isEditorBusy}
                  onError={setApiError}
                  loopRange={loopRange}
                  onClearLoop={() => changeLoopRange(null)}
                  onSeek={movePlayhead}
                />
              </div>
              <MasterChannelStrip />
            </div>

            <ArrangementTimeline
              tracks={snapshot?.tracks ?? []}
              bars={bars}
              ticksPerBar={ticksPerBar ?? TICKS_PER_QUARTER_NOTE * 4}
              disabled={isEditorBusy}
              loading={!snapshot && branchHeadLoading}
              engine={engine}
              isPlaying={isPlaying}
              playheadTick={playheadTick}
              loopRange={loopRange}
              onSeek={movePlayhead}
              onPlayheadChange={setPlayheadTick}
              onLoopRangeChange={changeLoopRange}
              onAddTrack={() => setAddTrackDialogOpen(true)}
              onEditTrack={(track) => {
                setApiError(null);
                setEditingTrack(track);
              }}
              onEditNotes={(track, startBar, clip) => {
                setApiError(null);
                setEditingNotesTrack(track);
                setEditingNotesStartBar(startBar);
                setEditingNotesClip(clip);
              }}
              onRemoveTrack={(trackId) => void handleRemoveTrack(trackId)}
              onUpdateTrack={handleUpdateTrack}
            />

            <p className="text-[10px] text-muted-foreground" aria-live="polite">
              {hasUnsavedChanges
                ? "Your latest edits are on this page. Save song to keep them."
                : "Changes are saved to your song when you choose Save song."}
            </p>
          </>
        )}
      </div>

      <StudioDialog
        open={addTrackDialogOpen}
        title="Add an instrument track"
        description="Choose a sound to add to your arrangement."
        onOpenChange={(open) => {
          setAddTrackDialogOpen(open);
          if (open) setApiError(null);
        }}
      >
        <div className="grid gap-2 overflow-y-auto p-3 sm:grid-cols-2">
          {apiError && (
            <p className="text-xs text-destructive sm:col-span-2" role="alert">
              {apiError}
            </p>
          )}
          {DAW_INSTRUMENTS.map((instrument) => (
            <button
              key={instrument.type}
              type="button"
              className="min-h-16 rounded border border-border bg-background px-3 py-2 text-left transition-colors hover:border-primary/60 hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => void handleAddTrack(instrument.type)}
              disabled={!snapshot || isEditorBusy}
            >
              <span className="block text-xs font-semibold">{instrument.label}</span>
              <span className="mt-1 block text-[10px] leading-4 text-muted-foreground">
                {instrument.description}
              </span>
            </button>
          ))}
        </div>
        <footer className="flex justify-end border-t border-border px-3 py-2">
          <button
            type="button"
            className={secondaryActionClass}
            onClick={() => setAddTrackDialogOpen(false)}
            disabled={savingRevision}
          >
            Cancel
          </button>
        </footer>
      </StudioDialog>

      {editingTrack && (
        <TrackEditDialog
          key={editingTrack.id}
          track={editingTrack}
          open
          error={apiError}
          onOpenChange={(open) => {
            if (!open) {
              setEditingTrack(null);
            }
          }}
          onSave={handleUpdateTrack}
        />
      )}
      {editingNotesTrack && snapshot && (
        <NoteTimelineDialog
          key={`${editingNotesTrack.id}-${editingNotesClip?.id ?? editingNotesStartBar}`}
          song={snapshot}
          track={editingNotesTrack}
          timeSignature={snapshot.timeSignature}
          startBar={editingNotesStartBar}
          clip={editingNotesClip}
          open
          onLoopRangeChange={changeLoopRange}
          onSeek={movePlayhead}
          onOpenChange={(open) => {
            if (!open) {
              setEditingNotesTrack(null);
              setEditingNotesClip(null);
            }
          }}
          onSave={handleUpdateTrack}
        />
      )}
    </main>
  );
}
