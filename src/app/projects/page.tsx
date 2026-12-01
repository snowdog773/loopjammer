"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client";
import { useAudio } from "@/contexts/AudioContext";
import {
  CLONE_DAW_PROJECT,
  DAW_PROJECT_PREVIEW,
  DELETE_DAW_PROJECT,
  MY_DAW_PROJECTS,
  type DawProjectSummary,
} from "@/lib/daw/operations";
import type { ProjectDocument } from "@/lib/daw/projectModel";

interface MyDawProjectsData {
  myDawProjects: DawProjectSummary[];
}

interface DawProjectPreviewData {
  dawProjectPreview: ProjectDocument | null;
}

interface CloneDawProjectData {
  cloneDawProject: DawProjectSummary;
}

interface DeleteDawProjectData {
  deleteDawProject: boolean;
}

interface ProjectIdVariables {
  projectId: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", {
        timeZone: "UTC",
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export default function Projects() {
  const { isPlaying, playSong, stopPlayback } = useAudio();
  const { data, loading, error, refetch } = useQuery<MyDawProjectsData>(
    MY_DAW_PROJECTS,
    { fetchPolicy: "cache-and-network" }
  );
  const [loadPreview] = useLazyQuery<
    DawProjectPreviewData,
    ProjectIdVariables
  >(DAW_PROJECT_PREVIEW, { fetchPolicy: "network-only" });
  const [cloneDawProject] = useMutation<
    CloneDawProjectData,
    ProjectIdVariables
  >(CLONE_DAW_PROJECT);
  const [deleteDawProject] = useMutation<
    DeleteDawProjectData,
    ProjectIdVariables
  >(DELETE_DAW_PROJECT);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [playingProjectId, setPlayingProjectId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const projects = data?.myDawProjects ?? [];

  useEffect(() => {
    if (!isPlaying) {
      setPlayingProjectId(null);
    }
  }, [isPlaying]);

  const handlePlay = async (projectId: string) => {
    setActionError(null);
    if (playingProjectId === projectId && isPlaying) {
      stopPlayback();
      setPlayingProjectId(null);
      return;
    }

    setBusyProjectId(projectId);
    try {
      stopPlayback();
      const result = await loadPreview({ variables: { projectId } });
      const preview = result.data?.dawProjectPreview;
      if (!preview) {
        throw new Error("Could not load this project's preview.");
      }

      const soloTrack = preview.tracks.find((track) => track.solo && !track.muted);
      const hasPlayableNotes = preview.tracks.some(
        (track) =>
          !track.muted &&
          (!soloTrack || track.id === soloTrack.id) &&
          track.events.length > 0
      );
      if (!hasPlayableNotes) {
        throw new Error("This project has no playable notes yet.");
      }

      setPlayingProjectId(projectId);
      await playSong(preview);
    } catch (playError) {
      setPlayingProjectId(null);
      setActionError(getErrorMessage(playError));
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleClone = async (project: DawProjectSummary) => {
    setActionError(null);
    setBusyProjectId(project.id);
    try {
      const result = await cloneDawProject({
        variables: { projectId: project.id },
      });
      if (!result.data?.cloneDawProject) {
        throw new Error("Could not clone this project.");
      }
      await refetch();
    } catch (cloneError) {
      setActionError(getErrorMessage(cloneError));
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleDelete = async (project: DawProjectSummary) => {
    if (
      !window.confirm(
        `Delete "${project.title}"? This will permanently remove the project and its history.`
      )
    ) {
      return;
    }

    setActionError(null);
    setBusyProjectId(project.id);
    try {
      const result = await deleteDawProject({
        variables: { projectId: project.id },
      });
      if (!result.data?.deleteDawProject) {
        throw new Error("Could not delete this project.");
      }
      if (playingProjectId === project.id) {
        stopPlayback();
        setPlayingProjectId(null);
      }
      await refetch();
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError));
    } finally {
      setBusyProjectId(null);
    }
  };

  return (
    <main className="mx-auto min-h-[calc(100vh-3rem)] max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
            Your workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Songs you own. Preview, clone, or remove a project from your library.
          </p>
        </div>
        <Link
          href="/create"
          className="inline-flex h-9 items-center rounded bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Create a song
        </Link>
      </header>

      {(actionError || error) && (
        <p
          className="mb-4 rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {actionError ?? error?.message}
        </p>
      )}

      {loading && projects.length === 0 ? (
        <p className="rounded border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          Loading your projects…
        </p>
      ) : error && projects.length === 0 ? null : projects.length === 0 ? (
        <section className="rounded-lg border border-dashed border-border bg-card/60 px-5 py-12 text-center">
          <h2 className="text-base font-semibold">Your project library is empty</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Start a song in the studio and it will appear here.
          </p>
          <Link
            href="/create"
            className="mt-5 inline-flex h-8 items-center rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Open the studio
          </Link>
        </section>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {projects.map((project) => {
            const isBusy = busyProjectId === project.id;
            const isPreviewPlaying =
              playingProjectId === project.id && isPlaying;

            return (
              <li key={project.id}>
                <article className="h-full rounded-lg border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold">
                        {project.title}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Updated{" "}
                        <time dateTime={project.updatedAt}>
                          {formatUpdatedAt(project.updatedAt)}
                        </time>
                      </p>
                    </div>
                    {isBusy && (
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        Working…
                      </span>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="h-8 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                      onClick={() => void handlePlay(project.id)}
                      disabled={busyProjectId !== null}
                    >
                      {isPreviewPlaying ? "Stop preview" : "Quick play"}
                    </button>
                    <button
                      type="button"
                      className="h-8 rounded border border-border px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                      onClick={() => void handleClone(project)}
                      disabled={busyProjectId !== null}
                    >
                      Clone
                    </button>
                    <button
                      type="button"
                      className="h-8 rounded border border-destructive/40 px-3 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      onClick={() => void handleDelete(project)}
                      disabled={busyProjectId !== null}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
