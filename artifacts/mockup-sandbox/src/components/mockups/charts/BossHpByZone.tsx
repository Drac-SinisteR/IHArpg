import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ZoneBossData {
  zone: number;
  zoneName: string;
  bossName: string;
  hp: number;
  exact: boolean;
}

const DATA: ZoneBossData[] = [
  { zone: 0, zoneName: 'Dark Woods', bossName: 'Goblin Wolf Rider Boss', hp: 15000, exact: true },
  { zone: 1, zoneName: 'Dark Cave', bossName: 'Bat Goddess Boss', hp: 130000, exact: true },
  { zone: 2, zoneName: 'Graveyard', bossName: 'Skeletal Mage Boss', hp: 201000, exact: true },
  { zone: 3, zoneName: 'Haunted Castle', bossName: 'Dragon Lord Boss', hp: 311000, exact: true },
  { zone: 4, zoneName: 'Demon Realm', bossName: 'Greater Chaos Spawn', hp: 311000, exact: true },
  { zone: 5, zoneName: 'Frozen Tundra', bossName: 'Greater Permafrost Wyrm', hp: 437000, exact: true },
  { zone: 6, zoneName: 'Volcanic Crater', bossName: 'Zone Lord (varies)', hp: 6846500, exact: false },
  { zone: 7, zoneName: 'Sunken Ruins', bossName: 'Zone Lord (varies)', hp: 13309000, exact: false },
  { zone: 8, zoneName: 'Cursed Swamp', bossName: 'Zone Lord (varies)', hp: 17442000, exact: false },
  { zone: 9, zoneName: 'Shadow Realm', bossName: 'Zone Lord (varies)', hp: 21651500, exact: false },
  { zone: 10, zoneName: 'Crystal Cavern', bossName: 'Zone Lord (varies)', hp: 25875500, exact: false },
  { zone: 11, zoneName: 'Sky Fortress', bossName: 'Zone Lord (varies)', hp: 30179500, exact: false },
  { zone: 12, zoneName: 'Undead Crypt', bossName: 'Zone Lord (varies)', hp: 34532000, exact: false },
  { zone: 13, zoneName: "Dragon's Lair", bossName: 'Zone Lord (varies)', hp: 38962500, exact: false },
  { zone: 14, zoneName: 'Abyssal Depths', bossName: 'Zone Lord (varies)', hp: 43441500, exact: false },
  { zone: 15, zoneName: 'Plague Wastes', bossName: 'Zone Lord (varies)', hp: 47977500, exact: false },
  { zone: 16, zoneName: 'Ancient Temple', bossName: 'Zone Lord (varies)', hp: 52655000, exact: false },
  { zone: 17, zoneName: 'Void Rift', bossName: 'Zone Lord (varies)', hp: 57339000, exact: false },
  { zone: 18, zoneName: 'Celestial Spire', bossName: 'Zone Lord (varies)', hp: 62085500, exact: false },
  { zone: 19, zoneName: 'Chaos Realm', bossName: 'Zone Lord (varies)', hp: 66956000, exact: false },
  { zone: 20, zoneName: 'Infernal Core', bossName: 'Zone Lord (varies)', hp: 72252000, exact: false },
  { zone: 21, zoneName: 'Astral Wastes', bossName: 'Zone Lord (varies)', hp: 78283000, exact: false },
  { zone: 22, zoneName: 'Blood Ocean', bossName: 'Zone Lord (varies)', hp: 84684000, exact: false },
  { zone: 23, zoneName: 'Forsaken Nexus', bossName: 'Zone Lord (varies)', hp: 91820500, exact: false },
  { zone: 24, zoneName: 'Iron Kingdom', bossName: 'Zone Lord (varies)', hp: 99382000, exact: false },
  { zone: 25, zoneName: 'Burning Purgatory', bossName: 'Zone Lord (varies)', hp: 107572000, exact: false },
  { zone: 26, zoneName: 'Eternal Frost', bossName: 'Zone Lord (varies)', hp: 116459500, exact: false },
  { zone: 27, zoneName: 'Ghost Realm', bossName: 'Zone Lord (varies)', hp: 126314500, exact: false },
  { zone: 28, zoneName: 'Necropolis', bossName: 'Zone Lord (varies)', hp: 136889500, exact: false },
  { zone: 29, zoneName: 'Lava Throne', bossName: 'Zone Lord (varies)', hp: 148780500, exact: false },
  { zone: 30, zoneName: 'Storm Citadel', bossName: 'Zone Lord (varies)', hp: 160908000, exact: false },
  { zone: 31, zoneName: 'Jungle Ruins', bossName: 'Zone Lord (varies)', hp: 173182000, exact: false },
  { zone: 32, zoneName: 'Kingdom of Dread', bossName: 'Zone Lord (varies)', hp: 187210500, exact: false },
  { zone: 33, zoneName: 'Shattered World', bossName: 'Zone Lord (varies)', hp: 202117000, exact: false },
  { zone: 34, zoneName: 'Twilight Abyss', bossName: 'Zone Lord (varies)', hp: 217169500, exact: false },
  { zone: 35, zoneName: 'Underworld Gate', bossName: 'Zone Lord (varies)', hp: 233110500, exact: false },
  { zone: 36, zoneName: 'Volcanic Empire', bossName: 'Zone Lord (varies)', hp: 250265500, exact: false },
  { zone: 37, zoneName: 'Warp Rift', bossName: 'Zone Lord (varies)', hp: 268161500, exact: false },
  { zone: 38, zoneName: "Titan's Throne", bossName: 'Zone Lord (varies)', hp: 286845000, exact: false },
  { zone: 39, zoneName: "God's Domain", bossName: 'Zone Lord (varies)', hp: 306877000, exact: false },
  { zone: 40, zoneName: 'Omega Wasteland', bossName: 'Zone Lord (varies)', hp: 327397000, exact: false },
  { zone: 41, zoneName: 'Soul Forges', bossName: 'Zone Lord (varies)', hp: 347620000, exact: false },
  { zone: 42, zoneName: "Demon Emperor's Keep", bossName: 'Zone Lord (varies)', hp: 369109000, exact: false },
  { zone: 43, zoneName: "Void Emperor's Domain", bossName: 'Zone Lord (varies)', hp: 391415000, exact: false },
  { zone: 44, zoneName: 'Dimension Break', bossName: 'Zone Lord (varies)', hp: 415975000, exact: false },
  { zone: 45, zoneName: "Eternity's End", bossName: 'Zone Lord (varies)', hp: 440299000, exact: false },
  { zone: 46, zoneName: 'Absolute Void', bossName: 'Zone Lord (varies)', hp: 463679500, exact: false },
  { zone: 47, zoneName: "Creation's Edge", bossName: 'Zone Lord (varies)', hp: 490177500, exact: false },
  { zone: 48, zoneName: 'Final Abyss', bossName: 'Zone Lord (varies)', hp: 516657000, exact: false },
  { zone: 49, zoneName: 'The Singularity', bossName: 'Zone Lord (varies)', hp: 544684500, exact: false },
  { zone: 50, zoneName: 'Origin of All', bossName: 'Zone Lord (varies)', hp: 587900000, exact: false },
];

function fmtHp(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
  return String(v);
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d: ZoneBossData = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-xl">
      <div className="font-bold text-slate-100">Zone {d.zone} — {d.zoneName}</div>
      <div className="text-slate-400">{d.bossName}</div>
      <div className="mt-1 font-mono text-red-300">{d.hp.toLocaleString()} HP</div>
      {!d.exact && <div className="mt-1 text-[10px] text-amber-400">Approximate — exact enemy varies per run</div>}
    </div>
  );
}

export function BossHpByZone() {
  return (
    <div className="min-h-screen w-full bg-slate-950 p-6 text-slate-100">
      <div className="mb-1 text-xl font-black tracking-tight">💀 Boss HP by Zone</div>
      <div className="mb-4 text-sm text-slate-400">
        Zones 0–5 show exact fixed-boss HP values. Zones 6–50 use the game's procedural "Zone Lord" scaling
        formula and are approximate (based on average enemy level per zone) — log scale y-axis.
      </div>
      <div className="h-[560px] w-full rounded-xl border border-slate-800 bg-slate-900/40 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DATA} margin={{ top: 10, right: 20, left: 10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="zone"
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              label={{ value: 'Zone', position: 'insideBottom', offset: -5, fill: '#94a3b8' }}
              interval={1}
            />
            <YAxis
              scale="log"
              domain={[10000, 'dataMax']}
              tickFormatter={fmtHp}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              width={55}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
            <Bar dataKey="hp" radius={[3, 3, 0, 0]}>
              {DATA.map((d) => (
                <Cell key={d.zone} fill={d.exact ? '#f87171' : '#6366f1'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-400" /> Exact (named boss)</div>
        <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Approximate (procedural zone lord)</div>
      </div>
    </div>
  );
}
