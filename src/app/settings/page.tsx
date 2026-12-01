"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export default function Settings() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("loopjammer-theme");
    const nextTheme: Theme =
      storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  const selectTheme = (nextTheme: Theme) => {
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.localStorage.setItem("loopjammer-theme", nextTheme);
    setTheme(nextTheme);
  };

  return (
    <main className="mx-auto min-h-[calc(100vh-3rem)] w-full max-w-3xl px-3 py-8 sm:px-5">
      <header className="mb-6 border-b border-border pb-4">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-primary">
          Preferences
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">Settings</h1>
      </header>
      <section className="rounded border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">Appearance</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose a light or dark studio interface.
            </p>
          </div>
          <div
            className="flex rounded border border-border p-0.5"
            role="group"
            aria-label="Color theme"
          >
            {(["light", "dark"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={theme === option}
                onClick={() => selectTheme(option)}
                className={`rounded px-3 py-1.5 text-xs capitalize transition-colors ${
                  theme === option
                    ? "bg-primary/15 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
