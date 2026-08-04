import { useGame } from '@/game/useGame';
import { ALL_ENEMY_TEMPLATES, RARITY_TIERS } from '@/game/data';
import { fmtN } from '@/lib/utils';

const DOSSIER_HEX = [
  '#cbd5e1','#60a5fa','#4ade80','#2dd4bf','#67e8f9','#c084fc',
  '#fb923c','#f472b6','#fbbf24','#fef08a','#fca5a5','#a5b4fc',
  '#6ee7b7','#fef9c3','#c4b5fd','#fda4af','#bae6fd','#d9f99d',
  '#f5d0fe','#fecdd3',
];

const RARITY_RANK: Record<string, number> = {
  legendary: 6, ancient: 5, mythic: 4,
  ultra_rare: 3, scarce: 3, very_rare: 2,
  epic: 2, rare: 1, uncommon: 0, common: 0,
};

function SectionHead({ hex, icon, label }: { hex: string; icon: string; label: string }) {
  return (
    <div style={{
      fontSize: '10px', fontWeight: 900, letterSpacing: '0.22em',
      textTransform: 'uppercase', color: hex + 'cc',
      marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px',
    }}>
      <span style={{ display: 'inline-block', width: '18px', height: '1px', background: hex + '66' }} />
      {icon} {label}
      <span style={{ display: 'inline-block', flex: 1, height: '1px', background: hex + '22' }} />
    </div>
  );
}

export function HunterDossierModal({ tidx, onClose }: { tidx: number; onClose: () => void }) {
  const { state } = useGame();
  const tierDef = RARITY_TIERS[tidx];
  if (!tierDef) return null;
  const hex = DOSSIER_HEX[tidx] ?? '#c084fc';

  // Enemies confirmed killed at this tier
  const rkc = state.rarityKillCounts ?? {};
  const confirmedKills: { name: string; emoji: string; count: number }[] = [];
  for (const [enemyName, byTier] of Object.entries(rkc)) {
    const count = (byTier as Record<number, number>)[tidx] ?? 0;
    if (count > 0) {
      const tmpl = ALL_ENEMY_TEMPLATES.find(t => t.name === enemyName);
      confirmedKills.push({ name: enemyName, emoji: tmpl?.emoji ?? '👹', count });
    }
  }
  confirmedKills.sort((a, b) => b.count - a.count);

  // Trophy drops from those enemies
  const confirmedNames = new Set(confirmedKills.map(k => k.name));
  const trophyMap: Record<string, { emoji: string; label: string; qty: number; color: string; rarity: string }> = {};
  for (const entry of state.dropLog ?? []) {
    if (!confirmedNames.has(entry.source)) continue;
    if (entry.emoji === '🧪' || entry.emoji === '💀') continue;
    if (!trophyMap[entry.label]) {
      trophyMap[entry.label] = { emoji: entry.emoji, label: entry.label, qty: 0, color: entry.color, rarity: entry.rarity };
    }
    trophyMap[entry.label].qty += entry.qty;
  }
  const trophies = Object.values(trophyMap).sort(
    (a, b) => (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0)
  );

  // Gathering ops
  const gac = state.gatherActionCounts ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
  const totalGather = gac.forest + gac.mountain + gac.quarry + gac.fishing;
  const totalKills = (state.tierKillCounts ?? [])[tidx] ?? 0;

  const gatherRows = [
    { icon: '🌲', label: 'Forest Ops',   value: gac.forest,   color: '#4ade80' },
    { icon: '⛰',  label: 'Mountain Ops', value: gac.mountain, color: '#94a3b8' },
    { icon: '🪨', label: 'Quarry Ops',   value: gac.quarry,   color: '#fb923c' },
    { icon: '🎣', label: 'Fishing Ops',  value: gac.fishing,  color: '#60a5fa' },
  ];

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ zIndex: 9999, background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        className="relative flex flex-col overflow-hidden"
        style={{
          width: 'min(96vw, 580px)',
          maxHeight: '88vh',
          background: 'linear-gradient(160deg, rgba(6,8,18,0.98) 0%, rgba(10,12,28,0.98) 100%)',
          border: `1px solid ${hex}44`,
          borderRadius: '14px',
          boxShadow: `0 0 60px ${hex}22, 0 0 120px ${hex}10, inset 0 1px 0 ${hex}22`,
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Scanline overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.012) 3px, rgba(255,255,255,0.012) 4px)',
            borderRadius: '14px',
          }}
        />

        {/* Header */}
        <div className="flex-shrink-0 px-6 pt-5 pb-4" style={{ borderBottom: `1px solid ${hex}22` }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.25em', textTransform: 'uppercase', color: hex + 'aa', marginBottom: '4px' }}>
                ◈ Hunter's Dossier — Classified
              </div>
              <div className="flex items-center gap-3">
                <span style={{ fontSize: '32px', filter: `drop-shadow(0 0 14px ${hex})` }}>{tierDef.emoji}</span>
                <div>
                  <div style={{ fontSize: '22px', fontWeight: 900, letterSpacing: '0.06em', color: hex, textShadow: `0 0 24px ${hex}99, 0 0 48px ${hex}44`, lineHeight: 1 }}>
                    T{tidx + 1} · {tierDef.name.toUpperCase()}
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: hex + '88', letterSpacing: '0.12em', marginTop: '3px', textTransform: 'uppercase' }}>
                    {fmtN(totalKills)} confirmed {totalKills === 1 ? 'kill' : 'kills'} · {confirmedKills.length} distinct target{confirmedKills.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex-shrink-0 flex items-center justify-center rounded-full transition-all"
              style={{ width: '28px', height: '28px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#64748b', fontSize: '14px' }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-5">

          {/* Confirmed Kills */}
          <div>
            <SectionHead hex={hex} icon="⚔" label="Confirmed Kills" />
            {confirmedKills.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#475569', fontStyle: 'italic', padding: '8px 4px' }}>
                No confirmed kills recorded at this tier.
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {confirmedKills.map((k, i) => (
                  <div
                    key={k.name}
                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg"
                    style={{
                      background: i === 0 ? `${hex}0f` : 'rgba(255,255,255,0.025)',
                      border: i === 0 ? `1px solid ${hex}33` : '1px solid rgba(255,255,255,0.04)',
                    }}
                  >
                    <span style={{ fontSize: '18px', lineHeight: 1, filter: i === 0 ? `drop-shadow(0 0 6px ${hex})` : 'none', flexShrink: 0 }}>{k.emoji}</span>
                    <span className="flex-1 text-sm font-semibold truncate" style={{ color: i === 0 ? hex : '#94a3b8' }}>{k.name}</span>
                    {i === 0 && (
                      <span style={{ fontSize: '9px', fontWeight: 900, letterSpacing: '0.15em', color: hex + 'aa', textTransform: 'uppercase', flexShrink: 0 }}>
                        Top Kill
                      </span>
                    )}
                    <span className="font-black tabular-nums text-sm flex-shrink-0" style={{ color: i === 0 ? hex : '#64748b' }}>
                      x{fmtN(k.count)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Trophy Drops */}
          <div>
            <SectionHead hex={hex} icon="🏆" label="Trophy Drops" />
            {trophies.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#475569', fontStyle: 'italic', padding: '8px 4px' }}>
                No drop records from these targets yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {trophies.slice(0, 16).map(t => {
                  const isRare = (RARITY_RANK[t.rarity] ?? 0) >= 1;
                  return (
                    <div
                      key={t.label}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
                      style={{
                        background: isRare ? `${t.color}0d` : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${isRare ? t.color + '33' : 'rgba(255,255,255,0.04)'}`,
                      }}
                    >
                      <span style={{ fontSize: '15px', lineHeight: 1, flexShrink: 0, filter: isRare ? `drop-shadow(0 0 5px ${t.color})` : 'none' }}>{t.emoji}</span>
                      <span className="flex-1 text-xs font-semibold truncate" style={{ color: isRare ? t.color : '#64748b' }}>{t.label}</span>
                      <span className="text-xs font-black tabular-nums flex-shrink-0" style={{ color: isRare ? t.color : '#475569' }}>
                        x{fmtN(t.qty)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Field Operations */}
          <div>
            <SectionHead hex={hex} icon="⛏" label="Field Operations" />
            <div className="grid grid-cols-2 gap-1">
              {gatherRows.map(row => (
                <div key={row.label} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ fontSize: '14px', lineHeight: 1 }}>{row.icon}</span>
                  <span className="flex-1 text-xs font-semibold" style={{ color: '#64748b' }}>{row.label}</span>
                  <span className="text-xs font-black tabular-nums" style={{ color: row.color }}>{fmtN(row.value)}</span>
                </div>
              ))}
              <div className="col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-lg" style={{ background: `${hex}0a`, border: `1px solid ${hex}22` }}>
                <span className="text-xs font-bold" style={{ color: hex + 'bb' }}>📊 Total Field Ops</span>
                <span className="text-xs font-black tabular-nums" style={{ color: hex }}>{fmtN(totalGather)}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-5 py-3" style={{ borderTop: `1px solid ${hex}18` }}>
          <button
            onClick={onClose}
            className="w-full py-2 rounded-lg font-black text-sm tracking-widest uppercase transition-all active:scale-95"
            style={{ background: `${hex}18`, color: hex, border: `1px solid ${hex}44`, letterSpacing: '0.2em' }}
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
}
