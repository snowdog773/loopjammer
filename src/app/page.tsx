import { SocialFeed } from "@/components/social-feed";

export default function Home() {
  return (
    <main className="mx-auto min-h-[calc(100vh-3rem)] w-full max-w-3xl px-3 py-8 sm:px-5">
      <header className="mb-5 border-b border-border pb-4">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-primary">
          LoopJammer
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">Home</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Recent activity from the community.
        </p>
      </header>
      <section aria-label="Recent activity">
        <SocialFeed />
      </section>
    </main>
  );
}
