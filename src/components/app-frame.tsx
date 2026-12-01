"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth0 } from "@auth0/auth0-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Studio", href: "/create" },
  { label: "Songs", href: "/projects" },
  { label: "Instruments", href: "/instruments" },
  { label: "Loops", href: "/loops" },
  { label: "Samples", href: "/samples" },
  { label: "Community", href: "/discussions" },
  { label: "Settings", href: "/settings" },
];

type Theme = "light" | "dark";

function TopNavAccount() {
  const { user, isAuthenticated, isLoading, loginWithRedirect, logout } =
    useAuth0();
  const displayName = user?.name || user?.nickname || "Account";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

  if (isLoading) {
    return (
      <span
        aria-label="Loading account"
        className="size-8 shrink-0 animate-pulse rounded-full bg-muted"
      />
    );
  }

  return (
    <details className="group relative shrink-0">
      <summary
        aria-label={isAuthenticated ? "Open account menu" : "Sign in"}
        className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full outline-none transition-colors hover:ring-2 hover:ring-primary focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
      >
        <Avatar className="size-8 border border-border">
          {isAuthenticated && user?.picture && (
            <AvatarImage src={user.picture} alt="" />
          )}
          <AvatarFallback className="text-xs font-semibold text-muted-foreground">
            {isAuthenticated ? (
              initials
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="size-4"
              >
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5" />
              </svg>
            )}
          </AvatarFallback>
        </Avatar>
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded border border-border bg-popover p-2 text-popover-foreground shadow-lg">
        {isAuthenticated ? (
          <>
            <div className="border-b border-border px-2 py-1.5">
              <p className="truncate text-xs font-semibold">{displayName}</p>
              {user?.email && (
                <p className="truncate text-[10px] text-muted-foreground">
                  {user.email}
                </p>
              )}
            </div>
            <Link
              href="/settings"
              className="mt-1 block rounded px-2 py-1.5 text-xs hover:bg-muted"
            >
              Settings
            </Link>
            <button
              type="button"
              className="w-full rounded px-2 py-1.5 text-left text-xs text-destructive hover:bg-muted"
              onClick={() =>
                logout({
                  logoutParams: { returnTo: window.location.origin },
                })
              }
            >
              Log out
            </button>
          </>
        ) : (
          <button
            type="button"
            className="w-full rounded px-2 py-1.5 text-left text-xs hover:bg-muted"
            onClick={() =>
              loginWithRedirect({
                authorizationParams: {
                  redirect_uri: `${window.location.origin}/login`,
                },
              })
            }
          >
            Sign in
          </button>
        )}
      </div>
    </details>
  );
}

export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("loopjammer-theme");
    const nextTheme: Theme =
      storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  return (
    <div className="min-h-screen min-w-0">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-[1800px] items-center gap-5 px-3 sm:px-5">
          <Link
            href="/"
            className="shrink-0 text-xs font-bold tracking-[0.16em] text-foreground"
          >
            LOOPJAMMER
          </Link>
          <nav
            aria-label="Main navigation"
            className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
          >
            {navigation.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`shrink-0 rounded px-2.5 py-1.5 text-xs transition-colors ${
                    isActive
                      ? "bg-primary/15 font-semibold text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <TopNavAccount />
        </div>
      </header>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
