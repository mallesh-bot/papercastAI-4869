export function HeroLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] gap-4">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20 animate-ping" />
        <div className="absolute inset-2 rounded-full border-2 border-indigo-400/40 animate-pulse" />
        <div className="absolute inset-4 rounded-full bg-indigo-500/30 animate-pulse" />
      </div>
      <p className="text-indigo-300/60 text-sm font-light tracking-widest uppercase">Loading</p>
    </div>
  );
}

export function StudioLoader({ label = "Preparing studio..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-1 rounded-full bg-indigo-400"
            style={{
              height: "24px",
              animation: `audioBar 1.2s ease-in-out infinite`,
              animationDelay: `${i * 0.12}s`,
            }}
          />
        ))}
      </div>
      <p className="text-zinc-400 text-sm">{label}</p>
      <style>{`
        @keyframes audioBar {
          0%, 100% { transform: scaleY(0.3); opacity: 0.4; }
          50% { transform: scaleY(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export function ErrorBoundaryFallback({ error, reset }: { error?: string; reset?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-8 rounded-xl border border-red-500/20 bg-red-500/5">
      <p className="text-red-400 text-sm">{error ?? "Something went wrong."}</p>
      {reset && (
        <button
          onClick={reset}
          className="px-4 py-2 text-xs rounded-lg bg-red-500/10 text-red-300 border border-red-500/20 hover:bg-red-500/20 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}
