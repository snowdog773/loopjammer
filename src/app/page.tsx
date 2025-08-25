import { SocialFeed } from "@/components/social-feed";

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center">
      {/* Background image placeholder */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 opacity-50" />

      <div className="relative z-10 text-center space-y-6">
        <SocialFeed />
      </div>
    </div>
  );
}
