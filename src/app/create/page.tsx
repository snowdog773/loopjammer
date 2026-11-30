"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client";
import { nanoid } from "nanoid";
import { GitBranch, Plus } from "lucide-react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DAW_INSTRUMENTS,
  createInstrumentInstance,
  type DawInstrumentType,
} from "@/lib/daw/instruments";
import {
  DAW_BRANCH_HEAD,
  DAW_PROJECT_BRANCHES,
  CREATE_DAW_BRANCH,
  CREATE_DAW_PROJECT,
  MY_DAW_PROJECTS,
  SAVE_DAW_REVISION,
  type DawBranch,
  type DawProjectSummary,
  type DawRevision,
} from "@/lib/daw/operations";
import {
  PROJECT_FORMAT_VERSION,
  TICKS_PER_QUARTER_NOTE,
  type ProjectDocument,
  type Track,
} from "@/lib/daw/projectModel";
import { TrackEditDialog } from "./components/track-edit-dialog";
import { TrackRow } from "./components/track-row";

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

interface CreateDawBranchData {
  createDawBranch: DawBranch;
}

interface SaveDawRevisionData {
  saveDawRevision: DawRevision;
}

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

export default function CreatePage() {
  const { isAuthenticated, isLoading: authLoading, loginWithRedirect } = useAuth0();
  const apolloClient = useApolloClient();
  const [projectTitle, setProjectTitle] = useState("Untitled project");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [newBranchName, setNewBranchName] = useState("");
  const [branchDialogOpen, setBranchDialogOpen] = useState(false);
  const [addTrackDialogOpen, setAddTrackDialogOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [authActionError, setAuthActionError] = useState<string | null>(null);

  const {
    data: projectsData,
    loading: projectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useQuery<MyDawProjectsData>(MY_DAW_PROJECTS, {
    skip: authLoading || !isAuthenticated,
    context: { requiresDawAuth: true },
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
    context: { requiresDawAuth: true },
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
  const activeBranch = branches.find((branch) => branch.id === activeBranchId);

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
    context: { requiresDawAuth: true },
    fetchPolicy: "cache-and-network",
  });
  const currentRevision =
    branchHeadVariables?.branchId === activeBranchId
    ? branchHeadData?.dawBranchHead ?? null
    : null;
  const snapshot = currentRevision?.snapshot ?? null;

  const [createDawProject, { loading: creatingProject }] = useMutation<
    CreateDawProjectData,
    { snapshot: ProjectDocument }
  >(CREATE_DAW_PROJECT, {
    context: { requiresDawAuth: true },
  });
  const [createDawBranch, { loading: creatingBranch }] = useMutation<
    CreateDawBranchData,
    { projectId: string; name: string; fromRevisionId?: string | null }
  >(CREATE_DAW_BRANCH, {
    context: { requiresDawAuth: true },
  });
  const [saveDawRevision, { loading: savingRevision }] = useMutation<
    SaveDawRevisionData,
    { branchId: string; snapshot: ProjectDocument; parentRevisionIds: string[] }
  >(SAVE_DAW_REVISION, {
    context: { requiresDawAuth: true },
  });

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
        throw new Error("The project was created without returning an ID.");
      }
      setActiveProjectId(projectId);
      setActiveBranchId(null);
      await refetchProjects();
    } catch (error) {
      setApiError(getErrorMessage(error));
    }
  };

  const persistSnapshot = async (
    nextSnapshot: ProjectDocument
  ): Promise<boolean> => {
    if (!activeBranchId) {
      setApiError("Choose a project branch before saving changes.");
      return false;
    }
    setApiError(null);
    try {
      const result = await saveDawRevision({
        variables: {
          branchId: activeBranchId,
          snapshot: nextSnapshot,
          parentRevisionIds: currentRevision ? [currentRevision.id] : [],
        },
      });
      const revision = result.data?.saveDawRevision;
      if (!revision) {
        throw new Error("The revision was saved without returning its data.");
      }

      apolloClient.writeQuery<DawBranchHeadData>({
        query: DAW_BRANCH_HEAD,
        variables: { branchId: activeBranchId },
        data: { dawBranchHead: revision },
      });
      if (activeProjectId) {
        const cachedBranches = apolloClient.readQuery<DawProjectBranchesData>({
          query: DAW_PROJECT_BRANCHES,
          variables: { projectId: activeProjectId },
        });
        if (cachedBranches) {
          apolloClient.writeQuery<DawProjectBranchesData>({
            query: DAW_PROJECT_BRANCHES,
            variables: { projectId: activeProjectId },
            data: {
              dawProjectBranches: cachedBranches.dawProjectBranches.map(
                (branch) =>
                  branch.id === activeBranchId
                    ? { ...branch, headRevisionId: revision.id }
                    : branch
              ),
            },
          });
        }
      }
      return true;
    } catch (error) {
      const message = getErrorMessage(error);
      setApiError(message);
      if (message.includes("Branch head changed")) {
        try {
          await Promise.all([refetchBranchHead(), refetchBranches()]);
        } catch (refreshError) {
          setApiError(
            `${message} The latest branch revision could not be reloaded: ${getErrorMessage(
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
    const nextTrack: Track = {
      id: nanoid(),
      name: `Track ${snapshot.tracks.length + 1}`,
      instrument: createInstrumentInstance(type, nanoid()),
      effects: [],
      events: [],
      volumeDb: 0,
      pan: 0,
      muted: false,
      solo: false,
    };
    const saved = await persistSnapshot({
      ...snapshot,
      tracks: [...snapshot.tracks, nextTrack],
    });
    if (saved) {
      setAddTrackDialogOpen(false);
    }
    return saved;
  };

  const handleUpdateTrack = async (updatedTrack: Track) => {
    if (!snapshot) {
      return false;
    }
    return persistSnapshot({
      ...snapshot,
      tracks: snapshot.tracks.map((track) =>
        track.id === updatedTrack.id ? updatedTrack : track
      ),
    });
  };

  const handleRemoveTrack = async (trackId: string) => {
    if (!snapshot) {
      return;
    }
    await persistSnapshot({
      ...snapshot,
      tracks: snapshot.tracks.filter((track) => track.id !== trackId),
    });
  };

  const handleCreateBranch = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!activeProjectId || !newBranchName.trim()) {
      return;
    }
    setApiError(null);
    try {
      const result = await createDawBranch({
        variables: {
          projectId: activeProjectId,
          name: newBranchName.trim(),
          fromRevisionId: currentRevision?.id ?? null,
        },
      });
      const branch = result.data?.createDawBranch;
      if (!branch) {
        throw new Error("The branch was created without returning its data.");
      }
      await refetchBranches();
      setActiveBranchId(branch.id);
      setNewBranchName("");
      setBranchDialogOpen(false);
    } catch (error) {
      setApiError(getErrorMessage(error));
    }
  };

  const handleLogin = async () => {
    setAuthActionError(null);
    try {
      await loginWithRedirect();
    } catch (error) {
      setAuthActionError(getErrorMessage(error));
    }
  };

  const queryError =
    projectsError?.message ??
    branchesError?.message ??
    branchHeadError?.message ??
    null;
  const displayedError = apiError ?? queryError;
  const isProjectBusy = projectsLoading || creatingProject;
  const isEditorBusy =
    savingRevision || creatingBranch || branchesLoading || branchHeadLoading;
  const ticksPerBar =
    snapshot &&
    (TICKS_PER_QUARTER_NOTE * 4 * snapshot.timeSignature.numerator) /
      snapshot.timeSignature.denominator;
  const bars = 4;

  if (authLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center p-8 text-sm text-muted-foreground">
        Checking your account…
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center p-6">
        <section className="w-full max-w-lg space-y-4 rounded-xl border bg-card p-8 text-center shadow-sm">
          <h1 className="text-2xl font-semibold">Create a project</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to create projects and save your DAW arrangements.
          </p>
          {authActionError && (
            <p className="text-sm text-destructive" role="alert">
              {authActionError}
            </p>
          )}
          <Button onClick={() => void handleLogin()}>Sign in</Button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 p-4 md:p-6">
        <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              LoopJammer Studio
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              Arrangement
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Build a track list and shape each instrument in its editor.
            </p>
          </div>

          {projects.length > 0 && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Project
                <select
                  className="h-9 min-w-48 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  value={activeProjectId ?? ""}
                  onChange={(event) => {
                    setActiveBranchId(null);
                    setActiveProjectId(event.target.value);
                  }}
                  disabled={projectsLoading || creatingProject || savingRevision}
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Branch
                <select
                  className="h-9 min-w-36 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  value={activeBranchId ?? ""}
                  onChange={(event) => setActiveBranchId(event.target.value)}
                  disabled={
                    branchesLoading || branches.length === 0 || savingRevision
                  }
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                type="button"
                variant="outline"
                className="h-9"
                onClick={() => setBranchDialogOpen(true)}
                disabled={!activeProjectId || isEditorBusy}
              >
                <GitBranch className="mr-2 size-4" />
                New branch
              </Button>
            </div>
          )}
        </header>

        {displayedError && (
          <div
            className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            <p className="font-medium">Could not complete the DAW request.</p>
            <p className="mt-1 break-words">{displayedError}</p>
          </div>
        )}

        {projectsError ? (
          <section className="mx-auto w-full max-w-xl rounded-xl border bg-card p-6 text-center">
            <h2 className="font-semibold">Projects could not be loaded</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Check your Auth0 API configuration and database connection, then
              retry.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() =>
                void refetchProjects().catch((error) =>
                  setApiError(getErrorMessage(error))
                )
              }
            >
              Retry
            </Button>
          </section>
        ) : projectsLoading && projects.length === 0 ? (
          <div className="rounded-xl border bg-card p-8 text-sm text-muted-foreground">
            Loading your projects…
          </div>
        ) : projects.length === 0 ? (
          <section className="mx-auto w-full max-w-xl rounded-xl border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Start a new project</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your first project starts with a main branch. Every saved change
              becomes a revision you can build on.
            </p>
            <form onSubmit={handleCreateProject} className="mt-5 flex gap-2">
              <Input
                aria-label="Project name"
                maxLength={120}
                required
                value={projectTitle}
                onChange={(event) => setProjectTitle(event.target.value)}
                placeholder="Project name"
              />
              <Button type="submit" disabled={creatingProject || !projectTitle.trim()}>
                {creatingProject ? "Creating…" : "Create project"}
              </Button>
            </form>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  {snapshot?.title ?? activeBranch?.name ?? "Loading arrangement"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {snapshot
                    ? `${snapshot.tempoBpm} BPM · ${snapshot.timeSignature.numerator}/${snapshot.timeSignature.denominator} · ${snapshot.tracks.length} tracks`
                    : "Loading the selected branch revision…"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {savingRevision
                    ? "Saving revision…"
                    : currentRevision
                      ? `Revision ${currentRevision.id.slice(0, 8)}`
                      : "Loading revision"}
                </span>
                <Button
                  type="button"
                  onClick={() => setAddTrackDialogOpen(true)}
                  disabled={!snapshot || isEditorBusy}
                >
                  <Plus className="mr-2 size-4" />
                  Add track
                </Button>
              </div>
            </div>

            <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="overflow-x-auto">
                <div className="min-w-[920px]">
                  <div className="flex border-b bg-muted/40">
                    <div className="w-72 shrink-0 border-r px-3 py-2 text-xs font-medium text-muted-foreground">
                      Track controls
                    </div>
                    <div
                      className="grid min-h-9 flex-1"
                      style={{
                        gridTemplateColumns: `repeat(${bars}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: bars }, (_, index) => (
                        <div
                          key={index}
                          className="border-r px-2 py-2 text-xs text-muted-foreground last:border-r-0"
                        >
                          Bar {index + 1}
                        </div>
                      ))}
                    </div>
                  </div>

                  {snapshot ? (
                    snapshot.tracks.length > 0 ? (
                      <ScrollArea className="max-h-[calc(100vh-330px)]">
                        {snapshot.tracks.map((track) => (
                          <TrackRow
                            key={track.id}
                            track={track}
                            bars={bars}
                            ticksPerBar={ticksPerBar ?? TICKS_PER_QUARTER_NOTE * 4}
                            disabled={isEditorBusy}
                            onEdit={() => {
                              setApiError(null);
                              setEditingTrack(track);
                            }}
                            onRemove={() => void handleRemoveTrack(track.id)}
                            onUpdate={handleUpdateTrack}
                          />
                        ))}
                      </ScrollArea>
                    ) : (
                      <div className="flex min-h-56 flex-col items-center justify-center gap-2 p-8 text-center">
                        <div className="rounded-full bg-primary/10 p-3 text-primary">
                          <Plus className="size-5" />
                        </div>
                        <h3 className="font-medium">Your arrangement is empty</h3>
                        <p className="max-w-sm text-sm text-muted-foreground">
                          Add an instrument track to start building this project.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          className="mt-2"
                          onClick={() => setAddTrackDialogOpen(true)}
                          disabled={isEditorBusy}
                        >
                          Add your first track
                        </Button>
                      </div>
                    )
                  ) : (
                    <div className="min-h-56 p-8 text-sm text-muted-foreground">
                      {branchHeadLoading
                        ? "Loading branch revision…"
                        : "This branch has no revision yet."}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <p className="text-xs text-muted-foreground">
              Track settings and mixer controls save as immutable revisions.
              MIDI note editing and playback controls are not part of this step.
            </p>
          </>
        )}
      </div>

      <Dialog
        open={addTrackDialogOpen}
        onOpenChange={(open) => {
          setAddTrackDialogOpen(open);
          if (open) setApiError(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add an instrument track</DialogTitle>
            <DialogDescription>
              Choose a supported instrument. A new track instance will be added
              to the current branch.
            </DialogDescription>
          </DialogHeader>
          {apiError && (
            <p className="text-sm text-destructive" role="alert">
              {apiError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {DAW_INSTRUMENTS.map((instrument) => (
              <button
                key={instrument.type}
                type="button"
                className="rounded-lg border bg-background p-4 text-left transition-colors hover:border-primary hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => void handleAddTrack(instrument.type)}
                disabled={!snapshot || isEditorBusy}
              >
                <span className="font-medium">{instrument.label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {instrument.description}
                </span>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddTrackDialogOpen(false)}
              disabled={savingRevision}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={branchDialogOpen}
        onOpenChange={(open) => {
          setBranchDialogOpen(open);
          if (open) setApiError(null);
        }}
      >
        <DialogContent>
          <form onSubmit={handleCreateBranch} className="space-y-5">
            <DialogHeader>
              <DialogTitle>Create a branch</DialogTitle>
              <DialogDescription>
                Start from the current revision so this branch has the same
                arrangement to work from.
              </DialogDescription>
            </DialogHeader>
            <label className="grid gap-2 text-sm font-medium">
              Branch name
              <Input
                autoFocus
                required
                maxLength={100}
                value={newBranchName}
                onChange={(event) => setNewBranchName(event.target.value)}
                placeholder="e.g. synth-idea"
              />
            </label>
            {apiError && (
              <p className="text-sm text-destructive" role="alert">
                {apiError}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBranchDialogOpen(false)}
                disabled={creatingBranch}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creatingBranch || !newBranchName.trim()}
              >
                {creatingBranch ? "Creating…" : "Create branch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {editingTrack && (
        <TrackEditDialog
          key={editingTrack.id}
          track={editingTrack}
          open
          saving={savingRevision}
          error={apiError}
          onOpenChange={(open) => {
            if (!open) {
              setEditingTrack(null);
            }
          }}
          onSave={handleUpdateTrack}
        />
      )}
    </main>
  );
}
