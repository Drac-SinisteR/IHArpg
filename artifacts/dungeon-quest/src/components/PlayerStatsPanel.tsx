import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES } from '@/game/data';
import { getTotalAttack, getTotalDefense } from '@/game/engine';
import { HpBar } from './HpBar';
import { fmtN } from '@/lib/utils';
import { getGearDef, craftFailChance, craftUpgradeChance } from '@/game/craftingData';
import type { CraftedGearSlot } from '@/game/craftingData';
import { GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR, computeGatheringBonuses } from '@/game/gatheringGearData';
import type { GatheringEquipment } from '@/game/types';

const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  rowBdrHot:  '1px solid rgba(100,130,165,0.7)',
  accent:     '#4a6278',
  bright:     '#8aaac8',
  bone:       '#b8c8d8',
  boneDim:    '#a8c0d0',
  ash:        '#2a3a4a',
  ashDim:     '#161e28',
  pos:        '#7ab8a0',
  neg:        '#b87a7a',
};

function fmtC(n: number): string {
  if (n >= 1_000_000_000_000) return (n / 1_000_000_000_000).toFixed(1).replace(/\.0$/, '') + 'T';
  if (n >= 1_000_000_000)     return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (n >= 1_000_000)         return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 10_000)            return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return fmtN(n);
}

function fmtPct(v: number): string {
  const pct = v * 100;
  const r = Math.round(pct);
  return `${r > 0 ? r : pct.toFixed(1)}%`;
}

function fmtGearStat(key: string, val: number): string {
  if (['critChance', 'critDamage', 'xpBonus', 'goldBonus', 'dodge', 'healOnKill'].includes(key)) {
    const pct = val * 100;
    const rounded = Math.round(pct);
    return `+${rounded > 0 ? rounded : pct.toFixed(1)}%`;
  }
  return `+${fmtC(Math.round(val))}`;
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      className="px-3 pt-2 pb-0.5 text-[13px] font-black uppercase tracking-wider border-b"
      style={{ color: G.accent, borderBottom: G.sectionBdr }}
    >
      {label}
    </div>
  );
}

/** A stat row with optional gear-bonus breakdown hint */
function StatRow({
  icon, label, value, sub, valueColor, buffLabel,
}: {
  icon: string; label: string; value: string | number;
  sub?: string; valueColor?: string; buffLabel?: string;
}) {
  return (
    <div className="flex items-start px-3 py-[3px]">
      <span className="text-sm mr-1.5 flex-shrink-0 w-4 text-center leading-none mt-px">{icon}</span>
      <span className="text-[12px] flex-1 leading-tight" style={{ color: G.boneDim }}>{label}</span>
      <div className="flex flex-col items-end">
        <span className="text-[12px] font-bold tabular-nums" style={{ color: valueColor ?? G.bone }}>
          {value}{buffLabel && <span style={{ color: '#f87171', fontWeight: 900 }}> {buffLabel}</span>}
        </span>
        {sub && (
          <span className="text-[12px] tabular-nums" style={{ color: G.boneDim }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

/* ── crafted gear constants ─────────────────────────────────────────────── */
const SLOT_ORDER: CraftedGearSlot[] = ['weapon', 'armor', 'ring', 'necklace', 'talisman'];

const SLOT_META: Record<CraftedGearSlot, { label: string; emoji: string; color: string }> = {
  weapon:   { label: 'Weapon',   emoji: '⚔️',  color: '#fb923c' },
  armor:    { label: 'Armor',    emoji: '🛡️',  color: '#60a5fa' },
  ring:     { label: 'Ring',     emoji: '💍',  color: '#a78bfa' },
  necklace: { label: 'Necklace', emoji: '📿',  color: '#f472b6' },
  talisman: { label: 'Talisman', emoji: '🔮',  color: '#34d399' },
};

const STAT_META: Record<string, { label: string; color: string }> = {
  atk:        { label: 'ATK',       color: '#fb923c' },
  def:        { label: 'DEF',       color: '#60a5fa' },
  hp:         { label: 'HP',        color: '#4ade80' },
  critChance: { label: 'Crit%',     color: '#f87171' },
  critDamage: { label: 'CritDmg',   color: '#fbbf24' },
  xpBonus:    { label: 'XP%',       color: '#a78bfa' },
  goldBonus:  { label: 'Gold%',     color: '#fbbf24' },
  dodge:      { label: 'Dodge',     color: '#67e8f9' },
  healOnKill: { label: 'Lifesteal', color: '#f9a8d4' },
};

const TIER_ROM = ['I','II','III','IV','V','VI','VII','VIII','IX','X',
                  'XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

const SKILL_META: { key: string; label: string; emoji: string; color: string }[] = [
  { key: 'weapon',   label: 'Weaponsmith', emoji: '⚔️',  color: '#fb923c' },
  { key: 'armor',    label: 'Armorsmith',  emoji: '🛡️',  color: '#60a5fa' },
  { key: 'ring',     label: 'Ring',        emoji: '💍',  color: '#a78bfa' },
  { key: 'necklace', label: 'Necklace',    emoji: '📿',  color: '#f472b6' },
  { key: 'talisman', label: 'Talisman',    emoji: '🔮',  color: '#34d399' },
  { key: 'alchemy',  label: 'Alchemy',     emoji: '⚗️',  color: '#818cf8' },
];

/* ── component ──────────────────────────────────────────────────────────── */
export function PlayerStatsPanel() {
  const { state } = useGame();
  const { player } = state;

  const sfLevel   = state.skyFortressLevel ?? 0;
  const wood  = state.meadowResources?.forest   ?? 0;
  const ore   = state.meadowResources?.mountain ?? 0;
  const stone = state.meadowResources?.quarry   ?? 0;
  const fish  = state.meadowResources?.fishing  ?? 0;

  /* ── Mirror the exact combat-loop gear aggregation ─────────────────── */
  const ce = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
  const equippedCount = SLOT_ORDER.filter(s => ce[s] != null).length;

  // Base weapon/armor from tier system (overridden by crafted piece if equipped)
  const baseWeapon = WEAPONS[player.equipment.weaponTier];
  const baseArmor  = ARMORS[player.equipment.armorTier];

  let weaponBonus = baseWeapon?.attackBonus ?? 0;
  let craftedWeaponAtk = 0;
  if (ce.weapon) {
    const wd = getGearDef('weapon', ce.weapon.typeId, ce.weapon.tier);
    if (wd) {
      const pm = 1 + (ce.weapon.plusLevel ?? 0) * 0.05;
      craftedWeaponAtk = Math.round((wd.stats.atk ?? 0) * pm);
      weaponBonus = craftedWeaponAtk;
    }
  }

  let armorBonus = baseArmor?.defenseBonus ?? 0;
  let craftedArmorDef = 0;
  if (ce.armor) {
    const ad = getGearDef('armor', ce.armor.typeId, ce.armor.tier);
    if (ad) {
      const pm = 1 + (ce.armor.plusLevel ?? 0) * 0.05;
      craftedArmorDef = Math.round((ad.stats.def ?? 0) * pm);
      armorBonus = craftedArmorDef;
    }
  }

  // Accumulate accessory-slot bonuses — scaled by plusLevel
  let gearAtk = 0, gearDef = 0, gearCrit = 0, gearCritDmg = 0;
  let gearXp = 0, gearGold = 0;
  for (const sl of ['ring', 'necklace', 'talisman'] as const) {
    const eq = ce[sl];
    if (eq) {
      const d = getGearDef(sl, eq.typeId, eq.tier);
      if (d) {
        const pm = 1 + (eq.plusLevel ?? 0) * 0.05;
        gearAtk     += (d.stats.atk        ?? 0) * pm;
        gearDef     += (d.stats.def        ?? 0) * pm;
        gearCrit    += (d.stats.critChance  ?? 0) * pm;
        gearCritDmg += (d.stats.critDamage  ?? 0) * pm;
        gearXp      += (d.stats.xpBonus     ?? 0) * pm;
        gearGold    += (d.stats.goldBonus   ?? 0) * pm;
      }
    }
  }
  weaponBonus += gearAtk;
  armorBonus  += gearDef;

  // Gem multipliers
  const gemAtkMult    = 1 + 0.01 * Math.floor((state.gemBonuses?.atk      ?? 0) / 10);
  const gemDefMult    = 1 + 0.01 * Math.floor((state.gemBonuses?.def      ?? 0) / 10);
  const gemCritDmgMult = 1 + 0.01 * Math.floor((state.gemBonuses?.crit_dmg ?? 0) / 10);

  // Active buffs
  const atkBonus        = state.atkBonusExpiry && Date.now() < state.atkBonusExpiry ? 50 : 0;
  const rageActive      = !!(state.rageExpiry && state.rageExpiry > Date.now());
  const rageLvl         = state.rageLevel ?? 1;
  const rageMult        = rageActive ? (1 + (5 + (rageLvl - 1) * 0.1) / 100) : 1;
  const craftRageActive = !!(state.combatRagePotionExpiry && state.combatRagePotionExpiry > Date.now());
  const craftRageMult   = craftRageActive ? (state.combatRagePotionMult ?? 1) : 1;
  const ironskinActive  = !!(state.ironskinExpiry && state.ironskinExpiry > Date.now());
  const ironskinLvl     = state.ironskinLevel ?? 1;
  const ironskinMult    = ironskinActive ? (1 + (5 + (ironskinLvl - 1) * 0.1) / 100) : 1;
  const burstActive     = !!(state.burstExpiry && state.burstExpiry > Date.now());
  const burstLvl        = state.burstLevel ?? 1;
  const burstDodgeMult  = burstActive ? (1 + (5 + (burstLvl - 1) * 0.1) / 100) : 1;

  // Final totals (matching combat loop exactly)
  const baseAtk   = Math.floor((getTotalAttack(player, weaponBonus) + atkBonus) * gemAtkMult);
  const totalAtk  = Math.floor(baseAtk * rageMult * craftRageMult);
  const baseDef   = Math.floor(getTotalDefense(player, armorBonus) * gemDefMult);
  const totalDef  = Math.floor(baseDef * ironskinMult);
  const totalCrit = Math.min(0.99, player.critChance + gearCrit);
  const totalCritDmg = player.critDamage * gemCritDmgMult + gearCritDmg;
  const effectiveDodge = Math.min(0.80, player.dodge * burstDodgeMult);

  // Gear contribution labels for ATK/DEF sub-rows
  const gearAtkContrib = (craftedWeaponAtk || gearAtk)
    ? craftedWeaponAtk + gearAtk : 0;
  const gearDefContrib = (craftedArmorDef || gearDef)
    ? craftedArmorDef + gearDef : 0;
  const gemAtkPct = Math.round((gemAtkMult - 1) * 100);
  const gemDefPct = Math.round((gemDefMult - 1) * 100);

  // Build ATK sub-label
  let atkSub: string | undefined;
  if (gearAtkContrib > 0 || gemAtkPct > 0) {
    const parts = [`base ${fmtC(player.baseAttack)}`];
    if (gearAtkContrib > 0) parts.push(`+${fmtC(gearAtkContrib)} gear`);
    if (gemAtkPct > 0) parts.push(`×${gemAtkMult.toFixed(2)} gem`);
    atkSub = parts.join(' ');
  }
  // Build DEF sub-label
  let defSub: string | undefined;
  if (gearDefContrib > 0 || gemDefPct > 0) {
    const parts = [`base ${fmtC(player.baseDefense)}`];
    if (gearDefContrib > 0) parts.push(`+${fmtC(gearDefContrib)} gear`);
    if (gemDefPct > 0) parts.push(`×${gemDefMult.toFixed(2)} gem`);
    defSub = parts.join(' ');
  }
  // Crit sub-label
  let critSub: string | undefined;
  if (gearCrit > 0) critSub = `base ${fmtPct(player.critChance)} +${fmtPct(gearCrit)} gear`;
  // CritDmg sub-label
  let critDmgSub: string | undefined;
  if (gearCritDmg > 0 || gemCritDmgMult > 1) {
    const parts = [`base ×${player.critDamage.toFixed(1)}`];
    if (gemCritDmgMult > 1) parts.push(`×${gemCritDmgMult.toFixed(2)} gem`);
    if (gearCritDmg > 0)    parts.push(`+${fmtPct(gearCritDmg)} gear`);
    critDmgSub = parts.join(' ');
  }

  // ATK buff label
  let atkBuffLabel: string | undefined;
  const buffParts: string[] = [];
  if (rageActive) buffParts.push(`Rage +${(5 + (rageLvl - 1) * 0.1).toFixed(1)}%`);
  if (craftRageActive) buffParts.push(`×${(state.combatRagePotionMult ?? 1).toFixed(1)} Rage`);
  if (buffParts.length) atkBuffLabel = buffParts.join(' ');

  /* ── crafting skills ─────────────────────────────────────────────────── */
  const craftSkills = player.craftingSkills ?? { alchemy:1, weapon:1, armor:1, ring:1, necklace:1, talisman:1 };

  return (
    <div
      className="flex flex-col h-full overflow-y-auto"
      style={{
        background: G.sectionBg,
        scrollbarWidth: 'thin',
        scrollbarColor: `${G.ash} transparent`,
      }}
    >
      <SectionHeader label="Stats" />

      <div className="px-3 pt-1 pb-1.5">
        <div className="flex justify-between text-[13px] mb-1" style={{ color: G.boneDim }}>
          <span>XP</span>
          <span className="tabular-nums">{fmtC(player.xp)} / {fmtC(player.xpToNext)}</span>
        </div>
        <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
      </div>

      <div className="mx-3 my-0.5 border-t" style={{ borderColor: 'rgba(55,70,90,0.35)' }} />

      {/* ATK — keep rage orange/red: meaningful buff state */}
      <StatRow
        icon={rageActive || craftRageActive ? '🔥' : '⚔'}
        label="ATK"
        value={fmtC(totalAtk)}
        sub={atkSub}
        valueColor={rageActive || craftRageActive ? '#f87171' : gearAtkContrib > 0 ? '#fb923c' : G.bone}
        buffLabel={atkBuffLabel}
      />

      {/* DEF — keep ironskin blue: meaningful buff state */}
      <StatRow
        icon={ironskinActive ? '🔵' : '🛡'}
        label="DEF"
        value={ironskinActive ? `${fmtC(totalDef)} (+${(5 + (ironskinLvl - 1) * 0.1).toFixed(1)}%)` : fmtC(totalDef)}
        sub={defSub}
        valueColor={ironskinActive ? '#60a5fa' : gearDefContrib > 0 ? '#93c5fd' : G.bone}
      />

      {/* Agility — keep burst green: meaningful buff state */}
      <StatRow
        icon={burstActive ? '🟢' : '⚡'}
        label="Agil"
        value={burstActive ? `${player.agility} (+${(5 + (burstLvl - 1) * 0.1).toFixed(1)}% Dodge)` : String(player.agility)}
        valueColor={burstActive ? '#86efac' : G.bone}
      />

      <div className="mx-3 my-1 border-t" style={{ borderColor: 'rgba(55,70,90,0.35)' }} />

      {/* Dodge — keep burst green: meaningful buff state */}
      <StatRow
        icon="💨"
        label="Dodge"
        value={burstActive ? `${(effectiveDodge * 100).toFixed(1)}%` : `${(player.dodge * 100).toFixed(1)}%`}
        valueColor={burstActive ? '#86efac' : G.bone}
      />

      {/* Crit % */}
      <StatRow
        icon="🎯"
        label="Crit%"
        value={`${(totalCrit * 100).toFixed(1)}%`}
        sub={critSub}
        valueColor={gearCrit > 0 ? '#f87171' : G.bone}
      />

      {/* Crit × */}
      <StatRow
        icon="💥"
        label="Crit×"
        value={`×${totalCritDmg.toFixed(2)}`}
        sub={critDmgSub}
        valueColor={gearCritDmg > 0 || gemCritDmgMult > 1 ? '#fbbf24' : G.bone}
      />

      {/* XP & Gold % from gear (only shown when non-zero) */}
      {gearXp > 0 && (
        <StatRow icon="✨" label="XP%" value={`+${fmtPct(gearXp)}`} valueColor="#a78bfa" sub="from gear" />
      )}
      {gearGold > 0 && (
        <StatRow icon="💰" label="Gold%" value={`+${fmtPct(gearGold)}`} valueColor="#fbbf24" sub="from gear" />
      )}

      <SectionHeader label="Resources" />

      <StatRow icon="🏰"  label="Fort."  value={`Lv.${sfLevel}`}  valueColor="#38bdf8" />
      <StatRow icon="🌲"  label="Wood"   value={fmtC(wood)}        valueColor="#86efac" />
      <StatRow icon="⛰"   label="Ore"    value={fmtC(ore)}         valueColor={G.bone} />
      <StatRow icon="🪨"  label="Stone"  value={fmtC(stone)}       valueColor="#fdba74" />
      <StatRow icon="🐟"  label="Fish"   value={fmtC(fish)}        valueColor="#67e8f9" />

      {/* ── Equipped Gear (5 shared slots) ───────────────────────────── */}
      {(() => {
        const ge = (state.gatheringEquipment ?? {}) as Record<string, { id: string; plusLevel: number } | undefined>;
        const PCT_STATS = new Set(['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill']);

        // 5 unified slots. Each slot can hold a crafted OR gathering piece, never both.
        // "weapon" (crafted) and "tool" (gathering) share the same physical slot.
        const UNIFIED: { craftSlot: CraftedGearSlot; gatherSlot: string; label: string }[] = [
          { craftSlot: 'weapon',   gatherSlot: 'tool',     label: 'Weapon / Tool' },
          { craftSlot: 'armor',    gatherSlot: 'armor',    label: 'Armour'        },
          { craftSlot: 'ring',     gatherSlot: 'ring',     label: 'Ring'          },
          { craftSlot: 'necklace', gatherSlot: 'necklace', label: 'Necklace'      },
          { craftSlot: 'talisman', gatherSlot: 'talisman', label: 'Talisman'      },
        ];

        const filled = UNIFIED.filter(u => ce[u.craftSlot] || ge[u.gatherSlot]).length;

        // Combat stat totals (crafted pieces only — gathering bonuses are per-item)
        const totals: Record<string, number> = {};
        for (const { craftSlot } of UNIFIED) {
          const eq = ce[craftSlot];
          if (!eq) continue;
          const def = getGearDef(craftSlot, eq.typeId, eq.tier);
          if (!def) continue;
          const pm = 1 + (eq.plusLevel ?? 0) * 0.05;
          for (const [k, v] of Object.entries(def.stats)) {
            if (typeof v === 'number' && v !== 0) {
              const scaled = PCT_STATS.has(k) ? (v as number) * pm : Math.round((v as number) * pm);
              totals[k] = (totals[k] ?? 0) + scaled;
            }
          }
        }
        const totalParts = Object.entries(totals).filter(([, v]) => v !== 0);

        return (
          <>
            <div className="px-3 pt-2 pb-0.5 text-[13px] font-black uppercase tracking-wider border-b flex items-center gap-2"
              style={{ color: G.accent, borderBottom: G.sectionBdr }}>
              <span>Equipped Gear</span>
              {filled > 0 && (
                <span className="ml-auto text-[12px] font-black px-1.5 py-px rounded-full"
                  style={{ background: G.ash, color: G.bright }}>{filled}/5</span>
              )}
            </div>

            <div className="px-2 py-1.5 flex flex-col gap-1.5">
              {filled === 0 && (
                <p className="text-[12px] italic px-1" style={{ color: G.boneDim }}>No gear equipped</p>
              )}
              {UNIFIED.map(({ craftSlot, gatherSlot, label }) => {
                const ceq = ce[craftSlot];
                const geq = ge[gatherSlot];

                // Crafted piece in this slot
                if (ceq) {
                  const meta = SLOT_META[craftSlot];
                  const def = getGearDef(craftSlot, ceq.typeId, ceq.tier)!;
                  const tierLabel = TIER_ROM[ceq.tier - 1] ?? `T${ceq.tier}`;
                  const plusMult = 1 + (ceq.plusLevel ?? 0) * 0.05;
                  const stats = Object.entries(def.stats)
                    .filter(([, v]) => typeof v === 'number' && (v as number) !== 0)
                    .map(([k, v]) => {
                      const raw = v as number;
                      return [k, PCT_STATS.has(k) ? raw * plusMult : Math.round(raw * plusMult)] as [string, number];
                    });
                  return (
                    <div key={craftSlot} className="rounded px-2 pt-1.5 pb-1"
                      style={{ background: G.rowBg, border: G.rowBdr, borderLeft: `3px solid ${meta.color}99` }}>
                      <div className="flex items-center gap-1 mb-1">
                        <span className="text-sm leading-none flex-shrink-0">{meta.emoji}</span>
                        <span className="text-[12px] font-bold flex-1 leading-tight truncate" style={{ color: G.bone }}>
                          {def.name}{(ceq.plusLevel ?? 0) > 0 && <span style={{ color: '#a78bfa', fontWeight: 900 }}> +{ceq.plusLevel}</span>}
                        </span>
                        <span className="text-[12px] font-black flex-shrink-0 px-1 py-px rounded"
                          style={{ background: G.ash, color: G.bright, letterSpacing: '0.05em' }}>{tierLabel}</span>
                      </div>
                      <div className="flex flex-col gap-px">
                        {stats.map(([k, v]) => {
                          const sm = STAT_META[k];
                          if (!sm) return null;
                          return (
                            <div key={k} className="flex items-center justify-between">
                              <span className="text-[12px] uppercase tracking-wider" style={{ color: G.boneDim }}>{sm.label}</span>
                              <span className="text-[13px] font-black tabular-nums" style={{ color: G.bright }}>{fmtGearStat(k, v)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                // Gathering piece in this slot
                if (geq) {
                  const def = GATHERING_GEAR_BY_ID[geq.id]!;
                  const rc = GATHER_GEAR_RARITY_COLOR[def.rarity] ?? '#94a3b8';
                  const plMult = 1 + geq.plusLevel * 0.05;
                  const bonuses: [string, string][] = [];
                  if (def.yieldPct    > 0) bonuses.push(['Yield',     `+${(def.yieldPct    * plMult).toFixed(1)}%`]);
                  if (def.nodeFindPct > 0) bonuses.push(['Node Find', `+${(def.nodeFindPct * plMult).toFixed(1)}%`]);
                  if (def.tierPct     > 0) bonuses.push(['Tier Luck', `+${(def.tierPct     * plMult).toFixed(1)}%`]);
                  return (
                    <div key={gatherSlot} className="rounded px-2 pt-1.5 pb-1"
                      style={{ background: G.rowBg, border: G.rowBdr, borderLeft: `3px solid ${rc}88` }}>
                      <div className="flex items-center gap-1 mb-0.5">
                        <span className="text-sm leading-none flex-shrink-0">{def.emoji}</span>
                        <span className="text-[12px] font-bold flex-1 leading-tight truncate" style={{ color: rc }}>
                          {def.name}{geq.plusLevel > 0 && <span style={{ color: '#a78bfa', fontWeight: 900 }}> +{geq.plusLevel}</span>}
                        </span>
                        <span className="text-[11px] font-bold capitalize" style={{ color: rc, opacity: 0.7 }}>{def.rarity}</span>
                      </div>
                      <div className="flex flex-col gap-px">
                        {bonuses.map(([k, v]) => (
                          <div key={k} className="flex items-center justify-between">
                            <span className="text-[12px] uppercase tracking-wider" style={{ color: G.boneDim }}>{k}</span>
                            <span className="text-[13px] font-black tabular-nums" style={{ color: '#4ade80' }}>{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                // Empty slot — skip (don't show clutter)
                return null;
              })}
            </div>

            {/* Total combat bonus summary */}
            {totalParts.length > 0 && (
              <div className="mx-2 mb-2 px-2 py-1.5 rounded" style={{ background: G.rowBg, border: G.rowBdr }}>
                <div className="text-[12px] font-black uppercase tracking-widest mb-1" style={{ color: G.boneDim }}>
                  Total combat bonus
                </div>
                <div className="flex flex-col gap-px">
                  {totalParts.map(([k, v]) => {
                    const sm = STAT_META[k];
                    if (!sm) return null;
                    return (
                      <div key={k} className="flex items-center justify-between">
                        <span className="text-[12px] uppercase tracking-wider" style={{ color: G.boneDim }}>{sm.label}</span>
                        <span className="text-[13px] font-black tabular-nums" style={{ color: G.bright }}>{fmtGearStat(k, v)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* ── Combat Skills ────────────────────────────────────────────── */}
      <SectionHeader label="⚔ Combat Skills" />
      <div className="px-2 pb-1.5 flex flex-col gap-1">
        {[
          { emoji: '👊', label: 'Rage',     lvl: state.rageLevel     ?? 1, color: '#f87171', active: !!(state.rageExpiry     && state.rageExpiry     > Date.now()) },
          { emoji: '🛡', label: 'Ironskin', lvl: state.ironskinLevel  ?? 1, color: '#93c5fd', active: !!(state.ironskinExpiry && state.ironskinExpiry > Date.now()) },
          { emoji: '⚡', label: 'Burst',    lvl: state.burstLevel     ?? 1, color: '#86efac', active: !!(state.burstExpiry    && state.burstExpiry    > Date.now()) },
          { emoji: '🌀', label: 'Overflow', lvl: state.overflowLevel  ?? 1, color: '#fbbf24', active: !!(state.overflowExpiry && Date.now() < state.overflowExpiry) },
        ].map(({ emoji, label, lvl, color, active }) => (
          <div key={label} className="flex items-center gap-2 px-2 py-1 rounded"
            style={{ background: active ? `${color}18` : G.rowBg, border: G.rowBdr, borderLeft: `3px solid ${color}${active ? 'cc' : '55'}` }}>
            <span className="text-sm leading-none" style={{ filter: active ? `drop-shadow(0 0 4px ${color})` : 'none' }}>{emoji}</span>
            <span className="text-[12px] font-bold flex-1" style={{ color: active ? color : G.bone }}>{label}</span>
            {active && <span className="text-[11px] font-bold animate-pulse" style={{ color }}>● Active</span>}
            <span className="text-[13px] font-black px-1.5 py-px rounded" style={{ background: G.ash, color: active ? color : G.bright }}>Lv.{lvl}</span>
          </div>
        ))}
        <p className="text-[11px] px-1" style={{ color: G.boneDim }}>Activate in combat · upgrade in ⚔ Skills tab</p>
      </div>

      {/* ── Gathering Skills ─────────────────────────────────────────── */}
      <SectionHeader label="🌿 Gathering Skills" />
      <div className="px-2 pb-1.5 flex flex-col gap-1">
        {([
          { nodeType: 'forest',   emoji: '🌲', label: 'Forest',   color: '#4ade80' },
          { nodeType: 'mountain', emoji: '⛰',  label: 'Mountain', color: '#94a3b8' },
          { nodeType: 'quarry',   emoji: '🪨', label: 'Quarry',   color: '#fb923c' },
          { nodeType: 'fishing',  emoji: '🎣', label: 'Fishing',  color: '#60a5fa' },
        ] as const).map(({ nodeType, emoji, label, color }) => {
          const lvl    = (state.meadowNodeLevel ?? {})[nodeType] ?? 1;
          const xp     = (state.meadowNodeXp   ?? {})[nodeType] ?? 0;
          const xpReq  = Math.floor(41 * Math.pow(2, lvl - 1));
          const xpPct  = Math.min(100, (xp / xpReq) * 100);
          return (
            <div key={nodeType} className="rounded px-2 py-1.5" style={{ background: G.rowBg, border: G.rowBdr, borderLeft: `3px solid ${color}55` }}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-sm leading-none">{emoji}</span>
                <span className="text-[12px] font-bold flex-1" style={{ color: G.bone }}>{label}</span>
                <span className="text-[11px] font-semibold px-1 py-px rounded" style={{ background: 'rgba(163,230,53,0.12)', color: '#a3e635' }} title="+0.1% XP per level">+{(lvl * 0.1).toFixed(1)}% XP</span>
                <span className="text-[13px] font-black px-1.5 py-px rounded" style={{ background: G.ash, color: G.bright }}>Lv.{lvl}</span>
              </div>
              <div className="rounded-full overflow-hidden" style={{ height: '3px', background: 'rgba(255,255,255,0.06)' }}>
                <div style={{ width: `${xpPct}%`, height: '100%', background: `linear-gradient(90deg,${color}70,${color})`, borderRadius: '9999px', transition: 'width 0.5s' }} />
              </div>
              <div className="text-right mt-0.5">
                <span className="text-[11px] tabular-nums" style={{ color: G.boneDim }}>{xp}/{xpReq} XP</span>
              </div>
            </div>
          );
        })}

        {/* ── Gathering Gear Bonuses ── */}
        {(() => {
          const ge = (state.gatheringEquipment ?? {}) as GatheringEquipment;
          const { yieldMult, nodeFindMult, tierBonus } = computeGatheringBonuses(ge);
          const yieldPct    = Math.round((yieldMult - 1) * 100);
          const findPct     = Math.round((nodeFindMult - 1) * 100);
          const tierPct     = Math.round(tierBonus * 1000);   // stored as 0.001 per 1%
          const hasAnyBonus = yieldPct > 0 || findPct > 0 || tierPct > 0;
          const bonusColor  = '#a3e635'; // lime-400
          return (
            <div className="rounded px-2 py-1.5 mt-0.5" style={{ background: 'rgba(16,30,10,0.85)', border: '1px solid rgba(163,230,53,0.22)', borderLeft: '3px solid rgba(163,230,53,0.55)' }}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="text-sm leading-none">⛏️</span>
                <span className="text-[11px] font-bold tracking-wide uppercase flex-1" style={{ color: bonusColor }}>Gathering Gear Bonuses</span>
                {!hasAnyBonus && <span className="text-[10px]" style={{ color: G.boneDim }}>no gear equipped</span>}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  { label: 'Yield',     value: yieldPct, suffix: '%', icon: '🌾', tip: 'More resources per gather tick' },
                  { label: 'Node Find', value: findPct,  suffix: '%', icon: '🔍', tip: 'Higher chance to spawn nodes'    },
                  { label: 'Tier Luck', value: tierPct,  suffix: '%', icon: '✨', tip: 'Better node rarity rolls'        },
                ] as const).map(({ label, value, suffix, icon }) => (
                  <div key={label} className="flex flex-col items-center rounded py-1" style={{ background: 'rgba(0,0,0,0.35)' }}>
                    <span className="text-[12px] leading-none mb-0.5">{icon}</span>
                    <span className="text-[10px] leading-none mb-0.5" style={{ color: G.boneDim }}>{label}</span>
                    <span className="text-[13px] font-black tabular-nums" style={{ color: value > 0 ? bonusColor : G.ash }}>
                      {value > 0 ? `+${value}${suffix}` : '—'}
                    </span>
                  </div>
                ))}
              </div>
              {hasAnyBonus && (
                <p className="text-[10px] mt-1.5 leading-tight" style={{ color: 'rgba(163,230,53,0.5)' }}>
                  Applied to all gather types · enchanting gear increases these bonuses
                </p>
              )}
            </div>
          );
        })()}

        <p className="text-[11px] px-1" style={{ color: G.boneDim }}>Level up by gathering at the Meadow (Zone 12)</p>
      </div>

      {/* ── Crafting Skills ──────────────────────────────────────────── */}
      <SectionHeader label="⚒ Crafting Skills" />
      <div className="px-2 py-1.5 flex flex-col gap-1">
        {SKILL_META.map(({ key, label, emoji, color }) => {
          const lvl = (craftSkills as unknown as Record<string, number>)[key] ?? 1;
          const fail = craftFailChance(lvl) * 100;
          const upg  = craftUpgradeChance(lvl) * 100;
          return (
            <div key={key}
              className="rounded px-2 py-1.5"
              style={{
                background: G.rowBg,
                border: G.rowBdr,
                borderLeft: `3px solid ${color}80`,
              }}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-sm leading-none flex-shrink-0">{emoji}</span>
                <span className="text-[12px] font-bold flex-1" style={{ color: G.bone }}>{label}</span>
                <span
                  className="text-[13px] font-black px-1.5 py-px rounded"
                  style={{ background: G.ash, color: G.bright, letterSpacing: '0.05em' }}
                >
                  Lv.{lvl}
                </span>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <div className="flex justify-between mb-0.5">
                    <span className="text-[12px] uppercase tracking-widest" style={{ color: G.boneDim }}>Fail</span>
                    <span className="text-[12px] font-bold tabular-nums" style={{ color: G.neg }}>{fail.toFixed(1)}%</span>
                  </div>
                  <div className="rounded-full overflow-hidden" style={{ height: '3px', background: 'rgba(184,122,122,0.15)' }}>
                    <div style={{ width: `${Math.min(100, (fail / 25) * 100)}%`, height: '100%', background: G.neg, borderRadius: '9999px' }} />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between mb-0.5">
                    <span className="text-[12px] uppercase tracking-widest" style={{ color: G.boneDim }}>Upgrade</span>
                    <span className="text-[12px] font-bold tabular-nums" style={{ color: G.bright }}>{upg.toFixed(1)}%</span>
                  </div>
                  <div className="rounded-full overflow-hidden" style={{ height: '3px', background: 'rgba(138,170,200,0.15)' }}>
                    <div style={{ width: `${Math.min(100, (upg / 15) * 100)}%`, height: '100%', background: G.bright, borderRadius: '9999px' }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

      </div>

      {/* ── Enchanting Skill ─────────────────────────────────────────── */}
      <SectionHeader label="✨ Enchanting" />
      <div className="px-2 pb-2 flex flex-col gap-1">
        {(() => {
          const encLvl = player.enchanterLevel ?? 1;
          const encXp  = player.enchanterXp    ?? 0;
          const encXpNeeded = encLvl * 50;
          const encXpPct = Math.min(100, (encXp / encXpNeeded) * 100);
          const bonusPct = ((encLvl - 1) * 0.25).toFixed(2);
          return (
            <div
              className="rounded px-2 py-1.5"
              style={{
                background: G.rowBg,
                border: G.rowBdr,
                borderLeft: '3px solid rgba(192,132,252,0.55)',
              }}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-sm leading-none flex-shrink-0" style={{ filter: 'drop-shadow(0 0 4px #c084fc)' }}>✨</span>
                <span className="text-[12px] font-bold flex-1" style={{ color: G.bone }}>Enchanting</span>
                <span
                  className="text-[13px] font-black px-1.5 py-px rounded"
                  style={{ background: G.ash, color: '#c084fc', letterSpacing: '0.05em' }}
                >
                  Lv.{encLvl}
                </span>
              </div>
              <div className="flex justify-between mb-0.5">
                <span className="text-[12px] uppercase tracking-widest" style={{ color: G.boneDim }}>Bonus chance</span>
                <span className="text-[12px] font-bold tabular-nums" style={{ color: '#c084fc' }}>+{bonusPct}%</span>
              </div>
              <div className="rounded-full overflow-hidden" style={{ height: '3px', background: 'rgba(192,132,252,0.12)' }}>
                <div style={{ width: `${encXpPct}%`, height: '100%', background: '#c084fc', borderRadius: '9999px', transition: 'width 0.5s' }} />
              </div>
              <div className="text-right mt-0.5">
                <span className="text-[11px] tabular-nums" style={{ color: G.boneDim }}>{encXp}/{encXpNeeded} XP</span>
              </div>
            </div>
          );
        })()}
        <p className="text-[11px] px-1" style={{ color: G.boneDim }}>Level up by succeeding at enchants in ✨ Enchant tab</p>
      </div>

    </div>
  );
}
