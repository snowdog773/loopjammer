export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center">
      {/* Background image placeholder */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 opacity-50" />

      <div className="relative z-10 text-center space-y-6">
        <h1 className="text-6xl font-bold text-white tracking-tight">
          LoopJammer
        </h1>

        <p className="text-xl text-slate-300 max-w-md">
          Create, share, and discover amazing music loops with the community
        </p>
      </div>
    </div>
  );
}
