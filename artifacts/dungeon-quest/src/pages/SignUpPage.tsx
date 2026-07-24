import { SignUp } from "@clerk/react";
import { useLocation } from "wouter";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const PERKS = [
  { icon: "⚔️", text: "51 zones to conquer" },
  { icon: "⚗️", text: "Craft gear & elixirs" },
  { icon: "🏆", text: "250+ titles to earn" },
  { icon: "🌿", text: "Gather & build your fortress" },
];

export function SignUpPage() {
  const [, setLocation] = useLocation();

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-4 overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 0%, #0d0a1a 0%, #070d1a 60%)" }}
    >
      {/* Ambient glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full opacity-15"
        style={{ background: "radial-gradient(ellipse at center, #7c3aed70 0%, transparent 70%)" }} />

      {/* Back to home */}
      <button
        onClick={() => setLocation("/")}
        className="absolute top-6 left-6 text-slate-400 hover:text-amber-400 text-sm flex items-center gap-1.5 transition-colors"
      >
        ← Back
      </button>

      {/* Logo + title */}
      <div className="mb-6 flex flex-col items-center gap-2 z-10">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-14 h-14" />
        <span className="text-amber-400 font-black tracking-widest text-sm uppercase">IHAsolo</span>
        <p className="text-slate-400 text-xs">Free account. No download. Start your legend.</p>
      </div>

      {/* Clerk form */}
      <div className="z-10 w-full max-w-[440px]">
        <SignUp
          routing="path"
          path={`${basePath}/sign-up`}
          signInUrl={`${basePath}/sign-in`}
        />
      </div>

      {/* Feature pills */}
      <div className="mt-6 z-10 flex flex-wrap justify-center gap-2">
        {PERKS.map(p => (
          <span key={p.text}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-300 border border-white/8 bg-white/[0.03]">
            <span>{p.icon}</span>{p.text}
          </span>
        ))}
      </div>
    </div>
  );
}
