import { useEffect, useRef } from "react";
import { useLocation } from "wouter";

const FEATURES = [
  {
    icon: "⚔️", title: "Turn-Based Combat",
    desc: "Click ATK or go hands-free with AUTO. Every exchange: you strike, enemy strikes back. Use ATK Surge, potions, and your Mastery Shields to survive the deepest zones.",
    color: "border-red-700/30 hover:border-red-500/50",
  },
  {
    icon: "🗺️", title: "51 Zones + Hundreds More",
    desc: "Fight through Dark Woods all the way to the Origin of All. Defeat each Zone Boss to unlock the next world. 🔒 Lock a zone to loop it indefinitely for focused grinding — unlock with one tap to advance again.",
    color: "border-cyan-700/30 hover:border-cyan-500/50",
  },
  {
    icon: "💀", title: "450+ Unique Monsters",
    desc: "Every enemy scales with your kills. Push 500 kills of one type and they permanently level up — hit 50,000 and earn a Mastery Shield that blocks a hit for life.",
    color: "border-rose-700/30 hover:border-rose-500/50",
  },
  {
    icon: "✦", title: "20-Tier Rarity System",
    desc: "1% of enemies spawn as rare variants — Uncommon (1.5×) all the way to Apocalyptic (200×). Higher rarity = more HP, ATK, DEF, XP and gold. Never skip a rare.",
    color: "border-purple-700/30 hover:border-purple-500/50",
  },
  {
    icon: "🏰", title: "Sky Fortress",
    desc: "Conquer Zone 12 to unlock your Sky Fortress — an upgradeable endgame stronghold. Level it up using Foundation Stones forged from gathered materials. 200+ upgrade levels.",
    color: "border-sky-700/30 hover:border-sky-500/50",
  },
  {
    icon: "🌿", title: "Gathering & The Meadow",
    desc: "Harvest Lumber, Ore, Stone, and Fish from leveling resource nodes. Enemies also spawn field nodes mid-combat — tap one for ×2 gather attempts. Rare higher-tier finds trigger a glowing popup and award bonus Gather XP.",
    color: "border-emerald-700/30 hover:border-emerald-500/50",
  },
  {
    icon: "⚗️", title: "Crafting — Elixirs, Tonics & Gear",
    desc: "Craft XP Elixirs (up to ×5 combat XP) and Gathering Tonics from combat materials. Forge gear across 5 crafted slots — Weapons, Armor, Rings, Necklaces, and Talismans — each with 20 types and 20 tiers of unique bonuses. Manage your crafted loadout in the Inventorium.",
    color: "border-orange-700/30 hover:border-orange-500/50",
  },
  {
    icon: "💀", title: "The Pit — Soul Gauntlet",
    desc: "An endless wave mode using enemies from your kill history. Each wave cleared earns 1 Soul permanently. 3 free runs per day.",
    color: "border-fuchsia-700/30 hover:border-fuchsia-500/50",
  },
  {
    icon: "🏆", title: "250+ Titles & Bonding",
    desc: "Earn titles by hitting milestones — kill counts, zone clears, crafting levels, gathering, rare kills and more. Bond a title for its permanent stat bonus. Pin any earned title under your name to wear it as a badge.",
    color: "border-amber-700/30 hover:border-amber-500/50",
  },
  {
    icon: "🌌", title: "The Beyond",
    desc: "After clearing all 51 zones, secret realms open. Fight legendary warriors in the Combat Arena or face Tarvokna, the Void Lord (Lv.10,000) in The Void.",
    color: "border-violet-700/30 hover:border-violet-500/50",
  },
  {
    icon: "🏬", title: "Player Market — Live Now",
    desc: "Buy and sell gathered materials and loot directly with other players. List items at your price, browse the exchange by category, and let listings sit for up to 90 days. A true player-driven economy.",
    color: "border-red-700/30 hover:border-red-500/50",
  },
  {
    icon: "🤝", title: "Player-to-Player Trading",
    desc: "Send real-time trade offers to any online player. Swap materials, potions, gold, and crafted gear — even enchanted items. Both sides confirm before anything moves. Full trade history in the Logs tab.",
    color: "border-teal-700/30 hover:border-teal-500/50",
  },
  {
    icon: "🏰", title: "Zone Tower — Per-Zone Upgrades",
    desc: "Permanently upgrade every zone you fight in. Spend gold and gathered materials to boost XP gain, gold drops, rare enemy spawn rates, and enemy drop chance — upgrades stack indefinitely per zone.",
    color: "border-indigo-700/30 hover:border-indigo-500/50",
  },
  {
    icon: "✨", title: "Gear Enchanting",
    desc: "Fuse 5 identical copies of any crafted item to attempt a +1 enchant. Each plus level adds +5% to all stats on that piece. Stack up to +10 for devastating power. Your Enchanter Level boosts success odds.",
    color: "border-purple-700/30 hover:border-purple-500/50",
  },
  {
    icon: "📊", title: "Global Leaderboard",
    desc: "Every player ranked live — by kills, gold, zone, and more. Rise to #1 and have your name etched in legend. The grind is real; the standings are ruthless.",
    color: "border-orange-700/30 hover:border-orange-500/50",
  },
  {
    icon: "⚡", title: "Weekend Bonus Events",
    desc: "Every Friday–Sunday: +75% XP and +100% Gold on every kill — stacks with rarity bonuses. Live countdown in the game header. The biggest grind window of the week.",
    color: "border-lime-700/30 hover:border-lime-500/50",
  },
];

const COMING_SOON = [
  { icon: "🗺️", label: "Hundreds of New Zones" },
  { icon: "👹", label: "New Enemy Factions" },
  { icon: "🌐", label: "Clan System" },
  { icon: "🔱", label: "Prestige & Ascension" },
  { icon: "⚔️", label: "PvP Duels" },
  { icon: "🎭", label: "Character Classes" },
];

const EMBERS = Array.from({ length: 40 }, (_, i) => ({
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
    const id = requestAnimationFrame(function animate() {
      frame++;
      el.style.textShadow = `
        0 0 ${20 + Math.sin(frame / 30) * 10}px rgba(201,162,39,0.9),
        0 0 ${55 + Math.sin(frame / 20) * 20}px rgba(201,162,39,0.45),
        0 0 ${100 + Math.sin(frame / 15) * 30}px rgba(201,162,39,0.2)
      `;
      requestAnimationFrame(animate);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070d1a] text-white select-none">

      {/* Animated embers */}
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

      {/* Radial glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[700px] rounded-full opacity-20"
          style={{ background: "radial-gradient(ellipse at center, #c9a22760 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 left-1/4 w-[600px] h-[500px] rounded-full opacity-10"
          style={{ background: "radial-gradient(ellipse at center, #7c3aed 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[500px] rounded-full opacity-10"
          style={{ background: "radial-gradient(ellipse at center, #dc2626 0%, transparent 70%)" }} />
      </div>

      {/* Subtle grid */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.025]"
        style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "60px 60px" }} />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center">
          <img src={`${import.meta.env.BASE_URL}game-logo.webp`} alt="Incremental Hero Adventure" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 px-3 py-1.5 rounded-full border border-white/5 bg-white/[0.02]">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Players online now
          </span>
          <button
            onClick={() => setLocation("/sign-in")}
            className="px-5 py-2 rounded-lg border border-amber-500/40 text-amber-400 text-sm font-semibold hover:bg-amber-500/10 transition-all duration-200"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Weekend event banner */}
      <div className="relative z-10 flex items-center justify-center gap-3 py-2 border-b border-amber-500/15"
        style={{ background: "linear-gradient(90deg, transparent, rgba(201,162,39,0.06), transparent)" }}>
        <span className="text-xs text-amber-400 font-semibold tracking-wide">🌙 Weekend Event Active</span>
        <span className="text-xs text-amber-300 font-bold">+75% XP &amp; +100% Gold on all kills</span>
        <span className="text-xs text-slate-200">· Every Fri–Sun</span>
      </div>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center pt-20 pb-16 px-6">
        <div className="mb-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-red-500/50 bg-red-500/10 text-red-300 text-xs font-bold tracking-widest uppercase">
          🔄 Early Access Beta — Refresh often for the latest updates
        </div>
        <div className="mb-6 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/8 text-amber-400 text-xs font-bold tracking-widest uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Free to Play · No Download Required
        </div>

        <h1
          ref={titleRef}
          className="text-7xl sm:text-9xl font-black tracking-tight uppercase mb-6"
          style={{ fontFamily: "Georgia, serif", color: "#c9a227", letterSpacing: "-0.02em" }}
        >
          IHA<br />solo
        </h1>

        <p className="text-lg sm:text-xl text-slate-200 max-w-2xl mb-3 leading-relaxed">
          A solo dark-fantasy RPG with{" "}
          <span className="text-amber-400 font-semibold">51+ cursed zones</span>,{" "}
          <span className="text-red-400 font-semibold">450+ unique monsters</span>,{" "}
          a <span className="text-sky-400 font-semibold">Sky Fortress</span> to build,{" "}
          a live <span className="text-red-400 font-semibold">Player Market</span>,{" "}
          <span className="text-purple-400 font-semibold">250+ titles</span> to earn, and a live{" "}
          <span className="text-orange-400 font-semibold">global leaderboard</span>.
        </p>

        <p className="text-sm text-slate-300 mb-10">No party needed. No download. Just you, your blade, and the darkness.</p>

        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <button
            onClick={() => setLocation("/sign-up")}
            className="group relative px-12 py-4 rounded-xl font-black text-lg uppercase tracking-widest overflow-hidden transition-all duration-300 hover:scale-105 hover:brightness-110"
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

        <div className="mt-14 flex flex-col items-center gap-1.5 text-slate-300 text-sm animate-bounce">
          <span>Scroll to explore</span>
          <span>↓</span>
        </div>
      </section>

      {/* Stats bar */}
      <section className="relative z-10 px-6 pb-16">
        <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { num: "51+",   label: "Danger Zones",         sub: "Hundreds more coming",     color: "text-red-400" },
            { num: "450+",  label: "Huntable Monsters",    sub: "New types incoming",        color: "text-purple-400" },
            { num: "250+",  label: "Earnable Titles",      sub: "With permanent bonuses",    color: "text-amber-400" },
            { num: "1000",  label: "Gear Tiers",           sub: "Weapon · Armor · Jewelry",  color: "text-sky-400" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center justify-center py-6 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all duration-300">
              <span className={`text-4xl font-black ${s.color}`}>{s.num}</span>
              <span className="text-sm text-slate-200 mt-1 tracking-widest uppercase font-bold">{s.label}</span>
              <span className="text-xs text-slate-300 mt-0.5">{s.sub}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Screenshot gallery */}
      <section className="relative z-10 px-6 pb-20">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-center text-3xl font-black text-amber-400 mb-2 tracking-wide uppercase">The World of IHAsolo</h2>
          <p className="text-center text-slate-300 text-base mb-8">Dark. Brutal. Beautiful.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { src: "game-shot-warrior.png",  label: "The Cursed Dungeon",    sub: "51 zones of escalating darkness" },
              { src: "game-shot-boss.png",     label: "Demon Boss Encounter",  sub: "Every zone ends in a brutal fight" },
              { src: "game-shot-dragon.png",   label: "The Sky Fortress",      sub: "Your endgame stronghold awaits" },
              { src: "game-shot-rogue.png",    label: "Shadow Assassin",       sub: "450+ unique monsters to hunt" },
            ].map((img) => (
              <div key={img.src}
                className="group relative overflow-hidden rounded-2xl border border-white/5 hover:border-amber-500/30 transition-all duration-500"
                style={{ boxShadow: "0 4px 40px rgba(0,0,0,0.6)" }}
              >
                <img
                  src={`${import.meta.env.BASE_URL}${img.src}`}
                  alt={img.label}
                  className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute bottom-0 left-0 p-4">
                  <p className="text-white font-bold text-base">{img.label}</p>
                  <p className="text-slate-300 text-sm">{img.sub}</p>
                </div>
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{ boxShadow: "inset 0 0 40px rgba(201,162,39,0.08)" }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="relative z-10 px-6 pb-24">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-center text-3xl font-black text-amber-400 mb-2 tracking-wide uppercase">Everything the Game Offers</h2>
          <p className="text-center text-slate-300 text-base mb-10">Deep systems, endless grind, growing world.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className={`group p-6 rounded-2xl border bg-white/[0.02] hover:bg-white/[0.04] transition-all duration-300 ${f.color}`}
              >
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-bold text-white mb-1.5 text-base group-hover:text-amber-400 transition-colors">{f.title}</h3>
                <p className="text-slate-300 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Coming Soon */}
      <section className="relative z-10 px-6 pb-24">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-3xl border border-violet-500/20 bg-violet-500/5 px-8 py-10 text-center"
            style={{ boxShadow: "0 0 60px rgba(139,92,246,0.06) inset" }}>
            <p className="text-violet-400 text-sm font-bold tracking-widest uppercase mb-3">The world keeps growing</p>
            <h2 className="text-3xl font-black text-white mb-2">Coming in Future Updates</h2>
            <p className="text-slate-300 text-base mb-8">IHAsolo is actively expanding — hundreds of new zones, new enemy factions, and new systems are in the pipeline.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {COMING_SOON.map(c => (
                <div key={c.label} className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-white/5 bg-white/[0.03] hover:bg-white/[0.05] transition-all duration-200">
                  <span className="text-xl">{c.icon}</span>
                  <span className="text-sm text-slate-200 font-semibold">{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 px-6 pb-24">
        <div className="max-w-2xl mx-auto text-center py-16 rounded-3xl border border-amber-500/20 bg-amber-500/5"
          style={{ boxShadow: "0 0 80px rgba(201,162,39,0.08) inset" }}>
          <p className="text-amber-400 text-sm font-bold tracking-widest uppercase mb-4">Your legend starts now</p>
          <h2 className="text-4xl font-black text-white mb-4">Ready to Grind?</h2>
          <p className="text-slate-300 mb-8 text-base">Free account. No credit card. Just you and the darkness — and a world that keeps growing.</p>
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-12 py-4 rounded-xl font-black text-lg uppercase tracking-widest transition-all duration-300 hover:scale-105 hover:brightness-110"
            style={{ background: "linear-gradient(135deg, #c9a227, #f0c040)", color: "#0d1528" }}
          >
            ⚔️ Enter the Dungeon
          </button>
          <p className="mt-4 text-xs text-slate-300">No download · Browser-based · Always free to start</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-6 h-6 opacity-60" />
            <span className="text-slate-300 text-sm font-semibold">IHAsolo</span>
          </div>
          <span className="text-slate-300 text-xs">© 2026 IHAsolo · Forge your legend · More zones and enemies coming soon</span>
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Live now
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes ember-rise {
          0%   { transform: translateY(0) scale(1);   opacity: 0; }
          10%  { opacity: 0.8; }
          90%  { opacity: 0.4; }
          100% { transform: translateY(-100vh) scale(0.3); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
