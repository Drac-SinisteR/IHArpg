import { useEffect, useRef } from "react";
import { useLocation } from "wouter";

const FEATURES = [
  { icon: "⚔️", title: "Turn-Based Combat", desc: "Strategic battles against 450+ unique monsters across 51 deadly zones." },
  { icon: "🏆", title: "Global Leaderboard", desc: "Rise to #1 Player. Compete live against warriors around the world." },
  { icon: "⚡", title: "Auto-Attack Mode", desc: "Set it and grind. Auto-attack while you strategize your next power-up." },
  { icon: "🧙", title: "Custom Hero", desc: "Upload your own avatar and forge a legend that's uniquely yours." },
  { icon: "💀", title: "Death & Rebirth", desc: "Fall in battle. Rise again. Each death makes you stronger." },
  { icon: "🌑", title: "51 Dark Zones", desc: "From the Dark Woods to the Origin of All — survival gets brutal fast." },
];

const EMBERS = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  delay: Math.random() * 8,
  duration: 5 + Math.random() * 7,
  size: 2 + Math.random() * 4,
}));

export function Landing() {
  const [, setLocation] = useLocation();
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    let frame = 0;
    const animate = () => {
      frame++;
      el.style.textShadow = `
        0 0 ${20 + Math.sin(frame / 30) * 10}px rgba(201,162,39,0.8),
        0 0 ${50 + Math.sin(frame / 20) * 20}px rgba(201,162,39,0.4),
        0 0 ${90 + Math.sin(frame / 15) * 30}px rgba(201,162,39,0.2)
      `;
      requestAnimationFrame(animate);
    };
    const id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070d1a] text-white select-none">

      {/* ── Animated ember particles ────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {EMBERS.map((e) => (
          <div
            key={e.id}
            className="absolute rounded-full bg-amber-400 opacity-0"
            style={{
              left: `${e.left}%`,
              bottom: "-10px",
              width: `${e.size}px`,
              height: `${e.size}px`,
              animation: `ember-rise ${e.duration}s ${e.delay}s ease-in infinite`,
              boxShadow: `0 0 ${e.size * 2}px rgba(251,191,36,0.8)`,
            }}
          />
        ))}
      </div>

      {/* ── Radial glow background ──────────────────────────── */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full opacity-20"
          style={{ background: "radial-gradient(ellipse at center, #c9a22750 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full opacity-10"
          style={{ background: "radial-gradient(ellipse at center, #7c3aed 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full opacity-10"
          style={{ background: "radial-gradient(ellipse at center, #dc2626 0%, transparent 70%)" }} />
      </div>

      {/* ── Grid overlay ────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "60px 60px" }} />

      {/* ── Header ──────────────────────────────────────────── */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-10 h-10" />
            <span className="font-bold text-amber-400 tracking-widest text-sm uppercase">IHAsolo</span>
          </div>
          <div className="w-px h-6 bg-white/10" />
          <a
            href="https://incremental-tower-siege.replit.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            title="Play IHAMMO"
          >
            <img src={`${import.meta.env.BASE_URL}ihammo-logo.svg`} alt="IHAMMO" className="w-10 h-10" />
            <span className="font-black tracking-widest text-sm uppercase" style={{ color: '#c4b5fd', textShadow: '0 0 12px rgba(167,139,250,0.5)' }}>IHAMMO</span>
          </a>
        </div>
        <button
          onClick={() => setLocation("/sign-in")}
          className="px-5 py-2 rounded-lg border border-amber-500/40 text-amber-400 text-sm font-semibold hover:bg-amber-500/10 transition-all duration-200"
        >
          Sign In
        </button>
      </header>

      {/* ── Hero section ────────────────────────────────────── */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center pt-20 pb-16 px-6">

        <div className="mb-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-semibold tracking-widest uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Live — Players Online Now
        </div>

        <h1
          ref={titleRef}
          className="text-6xl sm:text-8xl font-black tracking-tight uppercase mb-4"
          style={{ fontFamily: "Georgia, serif", color: "#c9a227" }}
        >
          IHA
          <br />
          solo
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-lg mb-3 leading-relaxed">
          A solo dark-fantasy RPG. Battle your way through{" "}
          <span className="text-amber-400 font-semibold">51 cursed zones</span>, hunt{" "}
          <span className="text-red-400 font-semibold">450+ unique monsters</span>, climb the{" "}
          <span className="text-purple-400 font-semibold">global leaderboard</span>, and grind until your name echoes in legend.
        </p>

        <p className="text-sm text-slate-600 mb-10">No party needed. Just you, your blade, and the darkness.</p>

        {/* ── CTAs ── */}
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <button
            onClick={() => setLocation("/sign-up")}
            className="group relative px-10 py-4 rounded-xl font-black text-lg uppercase tracking-widest overflow-hidden transition-all duration-300 hover:scale-105"
            style={{ background: "linear-gradient(135deg, #c9a227, #f0c040, #c9a227)", color: "#0d1528" }}
          >
            <span className="relative z-10">⚔️ Begin Your Quest</span>
            <div className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity"
              style={{ background: "radial-gradient(circle at center, #fff 0%, transparent 70%)" }} />
          </button>

          <button
            onClick={() => setLocation("/sign-in")}
            className="px-10 py-4 rounded-xl font-bold text-lg tracking-wide border-2 border-white/20 text-slate-300 hover:border-amber-500/50 hover:text-amber-400 transition-all duration-300 hover:scale-105"
          >
            Continue Quest →
          </button>
        </div>

        {/* ── Scroll hint ── */}
        <div className="mt-16 flex flex-col items-center gap-2 text-slate-600 text-xs animate-bounce">
          <span>Scroll to explore</span>
          <span>↓</span>
        </div>
      </section>

      {/* ── Floating stat banner ─────────────────────────────── */}
      <section className="relative z-10 px-6 pb-16">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-4">
          {[
            { num: "51", label: "Danger Zones", color: "text-red-400" },
            { num: "450+", label: "Huntable Monsters", color: "text-purple-400" },
            { num: "∞", label: "Glory to Earn", color: "text-amber-400" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center justify-center py-6 rounded-2xl border border-white/5 bg-white/[0.03]">
              <span className={`text-4xl font-black ${s.color}`}>{s.num}</span>
              <span className="text-xs text-slate-500 mt-1 tracking-widest uppercase">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features grid ───────────────────────────────────── */}
      <section className="relative z-10 px-6 pb-24">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center text-3xl font-black text-amber-400 mb-2 tracking-wide uppercase">The Quest Awaits</h2>
          <p className="text-center text-slate-500 text-sm mb-10">Everything you need. Nothing you don't.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group p-6 rounded-2xl border border-white/5 bg-white/[0.025] hover:border-amber-500/25 hover:bg-amber-500/5 transition-all duration-300"
              >
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-bold text-white mb-1 group-hover:text-amber-400 transition-colors">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────── */}
      <section className="relative z-10 px-6 pb-24">
        <div className="max-w-2xl mx-auto text-center py-16 rounded-3xl border border-amber-500/20 bg-amber-500/5"
          style={{ boxShadow: "0 0 60px rgba(201,162,39,0.08) inset" }}>
          <p className="text-amber-400 text-xs font-semibold tracking-widest uppercase mb-4">Your legend starts now</p>
          <h2 className="text-4xl font-black text-white mb-4">Ready to Grind?</h2>
          <p className="text-slate-400 mb-8 text-sm">Create your free account and enter the dungeon. No credit card. Just carnage.</p>
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-12 py-4 rounded-xl font-black text-lg uppercase tracking-widest transition-all duration-300 hover:scale-105 hover:brightness-110"
            style={{ background: "linear-gradient(135deg, #c9a227, #f0c040)", color: "#0d1528" }}
          >
            ⚔️ Enter the Dungeon
          </button>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-white/5 py-6 text-center text-slate-700 text-xs">
        © 2026 IHAsolo · Forge your legend
      </footer>

      {/* ── Keyframes injected inline ───────────────────────── */}
      <style>{`
        @keyframes ember-rise {
          0%   { transform: translateY(0) scale(1);   opacity: 0; }
          10%  { opacity: 0.8; }
          90%  { opacity: 0.4; }
          100% { transform: translateY(-100vh) scale(0.3) translateX(${Math.random() > 0.5 ? "" : "-"}30px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
