import { useGame } from '@/game/useGame';
import { FIELD_NODE_DROPS, FIELD_DROP_RATES, GATHER_NODE_INFO, GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY, MEADOW_POTION_ITEM_BY_KEY, POTION_TIERS, type GatherNodeKey, type FieldDropItem } from '@/game/data';
import { CRAFTING_MATERIALS } from '@/game/craftingData';
import { fmtN } from '@/lib/utils';

const NODE_KEYS: GatherNodeKey[] = ['forest', 'mountain', 'quarry', 'fishing'];

const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

export function InventoriumTab() {
  const { state, dispatch } = useGame();
  const fieldMaterials = state.fieldMaterials ?? {};
  const meadowResources = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

  const dropLookup: Record<string, { item: FieldDropItem; nodeType: GatherNodeKey }> = {};
  for (const nodeType of NODE_KEYS) {
    for (const item of FIELD_NODE_DROPS[nodeType]) {
      dropLookup[item.key] = { item, nodeType };
    }
  }

  const grouped: Record<GatherNodeKey, Array<{ item: FieldDropItem; qty: number }>> = {
    forest: [], mountain: [], quarry: [], fishing: [],
  };
  for (const [key, qty] of Object.entries(fieldMaterials)) {
    if (qty > 0 && dropLookup[key]) {
      const { item, nodeType } = dropLookup[key];
      grouped[nodeType].push({ item, qty });
    }
  }
  for (const nk of NODE_KEYS) {
    grouped[nk].sort((a, b) => RARITY_ORDER[a.item.rarity] - RARITY_ORDER[b.item.rarity]);
  }

  const totalDiscovered = Object.values(fieldMaterials).filter(q => q > 0).length;
  const totalPossible = 40;
  const totalQty = Object.values(fieldMaterials).reduce((s, q) => s + q, 0)
    + Object.values(meadowResources).reduce((s, q) => s + q, 0);

  const combatPotions = [
    { tier: 1, key: 'potion_t1',  def: POTION_TIERS[0], qty: state.player.potions ?? 0 },
    { tier: 2, key: 'potion_t2',  def: POTION_TIERS[1], qty: state.player.midPotions ?? 0 },
    { tier: 3, key: 'potion_t3',  def: POTION_TIERS[2], qty: state.player.largePotions ?? 0 },
    { tier: 4, key: 'potion_t4',  def: POTION_TIERS[3], qty: state.player.superPotions ?? 0 },
  ].filter(p => p.qty > 0);

  return (
    <div className="flex flex-col gap-4 pb-6">

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div>
          <h2 className="text-base font-black uppercase tracking-widest leading-tight" style={{ color: '#e2e8f0' }}>
            🎒 Inventorium
          </h2>
          <p className="text-[11px] mt-0.5" style={{ color: '#475569' }}>
            All items — gathered, dropped, bought, crafted &amp; gifted
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0 text-right">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
            {totalDiscovered}/{totalPossible} found
          </span>
          <span className="text-[10px]" style={{ color: '#334155' }}>
            {fmtN(totalQty)} total items
          </span>
        </div>
      </div>

      {/* ── Combat Potions ────────────────────────────────────── */}
      {combatPotions.length > 0 && (
        <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-2 mb-2.5">
            <span className="text-base leading-none" style={{ filter: 'drop-shadow(0 0 5px #22d3ee)' }}>🧪</span>
            <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#22d3ee' }}>Combat Potions</span>
            <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(34,211,238,0.12)', color: '#22d3ee' }}>
              {combatPotions.length} type{combatPotions.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {combatPotions.map(({ key, def, qty }) => (
              <div key={key}
                className="flex items-center gap-3 px-2.5 py-2 rounded-lg"
                style={{ background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.18)' }}>
                <span className="text-2xl leading-none flex-shrink-0"
                  style={{ filter: 'drop-shadow(0 0 6px #22d3ee)' }}>
                  {def.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold leading-tight" style={{ color: '#e2e8f0' }}>
                    {def.label}
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#94a3b8' }}>
                    ❤️ Restores {fmtN(def.restore)} HP · used from combat panel
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <div className="text-lg font-black tabular-nums leading-none"
                    style={{ color: '#22d3ee', textShadow: '0 0 10px rgba(34,211,238,0.5)' }}>
                    ×{fmtN(qty)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] mt-2 px-1" style={{ color: '#334155' }}>
            Equip &amp; use from the combat panel · sell via the Player Market tab
          </p>
        </div>
      )}

      {/* ── Base Resources ───────────────────────────────────── */}
      <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: '#475569' }}>
          Base Resources
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {NODE_KEYS.map(nk => {
            const nInfo = GATHER_NODE_INFO[nk];
            const qty = meadowResources[nk];
            return (
              <div key={nk} className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: `${nInfo.color}0d`, border: `1px solid ${nInfo.color}26` }}>
                <span className="text-xl leading-none flex-shrink-0"
                  style={{ filter: `drop-shadow(0 0 7px ${nInfo.color})` }}>
                  {nInfo.emoji}
                </span>
                <div>
                  <div className="text-[11px] font-semibold leading-tight" style={{ color: nInfo.color }}>
                    {nInfo.resource}
                  </div>
                  <div className="text-sm font-black tabular-nums" style={{ color: '#e2e8f0' }}>
                    {fmtN(qty)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Discovered Field Materials by node type ───────────── */}
      {NODE_KEYS.map(nk => {
        const nInfo = GATHER_NODE_INFO[nk];
        const items = grouped[nk];
        const nodeTotal = FIELD_NODE_DROPS[nk].length;
        const nodeFound = items.length;

        return (
          <div key={nk} className="rounded-xl p-3"
            style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>

            {/* Node header */}
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-base leading-none"
                style={{ filter: `drop-shadow(0 0 5px ${nInfo.color})` }}>
                {nInfo.emoji}
              </span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: nInfo.color }}>
                {nInfo.label} Materials
              </span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: `${nInfo.color}18`, color: nInfo.color }}>
                {nodeFound}/{nodeTotal}
              </span>
            </div>

            {items.length === 0 ? (
              <div className="text-xs italic px-1" style={{ color: '#334155' }}>
                Nothing found yet — gather at {nInfo.label} nodes to discover materials
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {items.map(({ item, qty }) => (
                  <div key={item.key}
                    className="flex items-center gap-3 px-2.5 py-2 rounded-lg"
                    style={{ background: `${item.color}0a`, border: `1px solid ${item.color}22` }}>

                    {/* Emoji */}
                    <span className="text-2xl leading-none flex-shrink-0"
                      style={{ filter: `drop-shadow(0 0 6px ${item.color})` }}>
                      {item.emoji}
                    </span>

                    {/* Name + rarity */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold leading-tight truncate" style={{ color: '#e2e8f0' }}>
                        {item.label}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                          style={{ background: `${item.color}22`, color: item.color }}>
                          {item.rarity.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px]" style={{ color: '#475569' }}>
                          {FIELD_DROP_RATES[item.rarity]} drop rate
                        </span>
                      </div>
                    </div>

                    {/* Quantity */}
                    <div className="flex-shrink-0 text-right">
                      <div className="text-lg font-black tabular-nums leading-none"
                        style={{ color: item.color, textShadow: `0 0 10px ${item.color}66` }}>
                        ×{fmtN(qty)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* ── Sky Fortress Materials ───────────────────────────── */}
      {(state.skyFortressMaterials ?? 0) > 0 && (
        <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(129,140,248,0.18)' }}>
          <div className="flex items-center gap-2 mb-2.5">
            <span className="text-base leading-none" style={{ filter: 'drop-shadow(0 0 5px #818cf8)' }}>🏰</span>
            <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#818cf8' }}>Sky Fortress Materials</span>
            <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(129,140,248,0.12)', color: '#818cf8' }}>
              Zone 12+
            </span>
          </div>
          <div
            className="flex items-center gap-3 px-2.5 py-2 rounded-lg"
            style={{ background: 'rgba(129,140,248,0.06)', border: '1px solid rgba(129,140,248,0.18)' }}>
            <span className="text-2xl leading-none flex-shrink-0" style={{ filter: 'drop-shadow(0 0 6px #818cf8)' }}>🪨</span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold leading-tight" style={{ color: '#e2e8f0' }}>Skystone Fragment</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                  style={{ background: 'rgba(129,140,248,0.18)', color: '#818cf8' }}>
                  uncommon
                </span>
                <span className="text-[10px]" style={{ color: '#475569' }}>1% drop · Zone 12 enemies · Sky Fortress upgrade material</span>
              </div>
            </div>
            <div className="flex-shrink-0 text-right">
              <div className="text-lg font-black tabular-nums leading-none"
                style={{ color: '#818cf8', textShadow: '0 0 10px #818cf866' }}>
                ×{fmtN(state.skyFortressMaterials ?? 0)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Zone Drops ───────────────────────────────────────── */}
      {(() => {
        const ZONE_BLOOD_LOOKUP = { ...GOBLIN_BLOOD_BY_KEY, ...DEMON_BLOOD_BY_KEY, ...OCULUS_BY_KEY };
        const zoneDropItems = Object.entries(fieldMaterials)
          .filter(([k, qty]) => qty > 0 && ZONE_BLOOD_LOOKUP[k])
          .map(([k, qty]) => ({ item: ZONE_BLOOD_LOOKUP[k], qty }));
        if (zoneDropItems.length === 0) return null;
        return (
          <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-base leading-none" style={{ filter: 'drop-shadow(0 0 5px #ef4444)' }}>🩸</span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#ef4444' }}>Zone Drops</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
                {zoneDropItems.length} type{zoneDropItems.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {zoneDropItems.map(({ item, qty }) => (
                <div key={item.key}
                  className="flex items-center gap-3 px-2.5 py-2 rounded-lg"
                  style={{ background: `${item.color}0a`, border: `1px solid ${item.color}22` }}>
                  <span className="text-2xl leading-none flex-shrink-0"
                    style={{ filter: `drop-shadow(0 0 6px ${item.color})` }}>
                    {item.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold leading-tight" style={{ color: '#e2e8f0' }}>
                      {item.label}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                        style={{ background: `${item.color}22`, color: item.color }}>
                        {item.rarity.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px]" style={{ color: '#475569' }}>{item.dropNote}</span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <div className="text-lg font-black tabular-nums leading-none"
                      style={{ color: item.color, textShadow: `0 0 10px ${item.color}66` }}>
                      ×{fmtN(qty)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Crafted Potions ──────────────────────────────────── */}
      {(() => {
        const craftedPotions = Object.entries(MEADOW_POTION_ITEM_BY_KEY)
          .map(([key, def]) => ({ key, def, qty: fieldMaterials[key] ?? 0 }))
          .filter(p => p.qty > 0);
        if (craftedPotions.length === 0) return null;
        const now = Date.now();
        const potionActive = (state.meadowPotionExpiry ?? 0) > now;
        return (
          <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(167,139,250,0.18)' }}>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-base leading-none" style={{ filter: 'drop-shadow(0 0 5px #a78bfa)' }}>🧪</span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#a78bfa' }}>Crafted Potions</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(167,139,250,0.12)', color: '#a78bfa' }}>
                {craftedPotions.length} type{craftedPotions.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {craftedPotions.map(({ key, def, qty }) => (
                <div key={key}
                  className="flex items-center gap-3 px-2.5 py-2 rounded-lg"
                  style={{ background: 'rgba(167,139,250,0.07)', border: '1px solid rgba(167,139,250,0.18)' }}>
                  <span className="text-2xl leading-none flex-shrink-0"
                    style={{ filter: 'drop-shadow(0 0 6px #a78bfa)' }}>
                    {def.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold leading-tight" style={{ color: '#e2e8f0' }}>
                      {def.label}
                    </div>
                    <div className="text-[10px] mt-0.5" style={{ color: '#94a3b8' }}>
                      🌿 {def.durationLabel} Meadow access · x2 drops during events
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="text-lg font-black tabular-nums"
                      style={{ color: '#a78bfa', textShadow: '0 0 10px rgba(167,139,250,0.5)' }}>
                      ×{fmtN(qty)}
                    </div>
                    <button
                      onClick={() => dispatch({ type: 'USE_MEADOW_POTION', payload: { key } })}
                      disabled={potionActive}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all active:scale-95"
                      style={potionActive ? {
                        background: 'rgba(30,41,59,0.5)',
                        color: '#334155',
                        cursor: 'not-allowed',
                        border: '1px solid rgba(51,65,85,0.3)',
                      } : {
                        background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                        color: '#fff',
                        cursor: 'pointer',
                        boxShadow: '0 0 10px rgba(124,58,237,0.4)',
                        border: '1px solid transparent',
                      }}>
                      {potionActive ? 'Active' : 'Use'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {potionActive && (
              <p className="text-[10px] mt-2 text-center" style={{ color: '#475569' }}>
                A potion is already active — wait for it to expire before using another
              </p>
            )}
          </div>
        );
      })()}

      {/* ── Combat Drop Materials ────────────────────────────── */}
      {(() => {
        const RARITY_ORDER = ['common','uncommon','rare','epic','legendary'];
        const RARITY_COLORS: Record<string, string> = {
          common: '#94a3b8', uncommon: '#4ade80', rare: '#60a5fa', epic: '#a78bfa', legendary: '#f59e0b',
        };
        const RARITY_BG: Record<string, string> = {
          common: 'rgba(148,163,184,0.06)', uncommon: 'rgba(74,222,128,0.06)', rare: 'rgba(96,165,250,0.06)',
          epic: 'rgba(167,139,250,0.06)', legendary: 'rgba(245,158,11,0.06)',
        };
        const RARITY_BORDER: Record<string, string> = {
          common: 'rgba(148,163,184,0.12)', uncommon: 'rgba(74,222,128,0.18)', rare: 'rgba(96,165,250,0.18)',
          epic: 'rgba(167,139,250,0.22)', legendary: 'rgba(245,158,11,0.28)',
        };

        const combatMats = CRAFTING_MATERIALS
          .map(mat => ({ mat, qty: fieldMaterials[mat.id] ?? 0 }))
          .filter(({ qty }) => qty > 0)
          .sort((a, b) => RARITY_ORDER.indexOf(b.mat.rarity) - RARITY_ORDER.indexOf(a.mat.rarity));

        if (combatMats.length === 0) return null;

        // Group by zone
        const byZone: Record<number, typeof combatMats> = {};
        for (const entry of combatMats) {
          const z = entry.mat.zone;
          if (!byZone[z]) byZone[z] = [];
          byZone[z].push(entry);
        }

        return (
          <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(251,146,60,0.15)' }}>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-base leading-none">⚔️</span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#fb923c' }}>Combat Materials</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(251,146,60,0.1)', color: '#fb923c' }}>
                {combatMats.length} type{combatMats.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {Object.entries(byZone).sort(([a], [b]) => Number(a) - Number(b)).map(([zone, mats]) => (
                <div key={zone}>
                  <div className="text-[9px] font-bold uppercase tracking-widest mb-1.5" style={{ color: '#475569' }}>
                    Zone {zone}
                  </div>
                  <div className="flex flex-col gap-1">
                    {mats.map(({ mat, qty }) => (
                      <div key={mat.id}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg"
                        style={{ background: RARITY_BG[mat.rarity], border: `1px solid ${RARITY_BORDER[mat.rarity]}` }}>
                        <span className="text-xl leading-none flex-shrink-0">{mat.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold leading-tight truncate" style={{ color: '#e2e8f0' }}>
                            {mat.name}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full capitalize"
                              style={{ background: RARITY_BG[mat.rarity], color: RARITY_COLORS[mat.rarity] }}>
                              {mat.rarity}
                            </span>
                          </div>
                        </div>
                        <div className="text-base font-black tabular-nums flex-shrink-0"
                          style={{ color: RARITY_COLORS[mat.rarity], textShadow: `0 0 8px ${RARITY_COLORS[mat.rarity]}60` }}>
                          ×{fmtN(qty)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Coming Soon footer ───────────────────────────────── */}
      <div className="rounded-xl p-4 text-center"
        style={{ background: 'rgba(15,23,42,0.4)', border: '1px dashed rgba(255,255,255,0.05)' }}>
        <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#334155' }}>
          🛒 Player Market
        </div>
        <div className="text-[11px]" style={{ color: '#1e293b' }}>
          Trade crafted potions and rare materials with other players
        </div>
      </div>

    </div>
  );
}
