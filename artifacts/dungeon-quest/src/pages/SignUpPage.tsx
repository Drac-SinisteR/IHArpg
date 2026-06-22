import { SignUp } from "@clerk/react";
import { useLocation } from "wouter";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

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
        className="absolute top-6 left-6 text-slate-500 hover:text-amber-400 text-sm flex items-center gap-2 transition-colors"
      >
        ← Back
      </button>

      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-3 z-10">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Dungeon Quest" className="w-16 h-16" />
        <span className="text-amber-400 font-black tracking-widest text-xs uppercase">Dungeon Quest</span>
      </div>

      <div className="z-10 w-full max-w-[440px]">
        <SignUp
          routing="path"
          path={`${basePath}/sign-up`}
          signInUrl={`${basePath}/sign-in`}
        />
      </div>
    </div>
  );
}
