import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, GATHER_NODE_INFO } from '@/game/data';
import { isMeadowWindowActive } from '@/lib/meadowWindowUtils';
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
  // Combine both pools: meadow-gathered (meadowResources) + field combat drops (fieldMaterials)
  // so the sidebar always matches the total usable for upgrades.
  const _fm   = state.fieldMaterials ?? {};
  const wood  = (state.meadowResources?.forest   ?? 0) + (_fm['rough_lumber']  ?? 0);
  const ore   = (state.meadowResources?.mountain ?? 0) + (_fm['iron_chunk']    ?? 0);
  const stone = (state.meadowResources?.quarry   ?? 0) + (_fm['common_stone']  ?? 0);
  const fish  = (state.meadowResources?.fishing  ?? 0) + (_fm['river_fish']    ?? 0);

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
      className="flex flex-col overflow-y-auto"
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
        value={ironskinActive ? `${fmtC(totalDef)} (+${(5 + (ironskinLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '')}%)` : fmtC(totalDef)}
        sub={defSub}
        valueColor={ironskinActive ? '#60a5fa' : gearDefContrib > 0 ? '#93c5fd' : G.bone}
      />

      {/* Agility — keep burst green: meaningful buff state */}
      <StatRow
        icon={burstActive ? '🟢' : '⚡'}
        label="Agil"
        value={burstActive ? `${player.agility} (+${(5 + (burstLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '')}% Dodge)` : String(player.agility)}
        valueColor={burstActive ? '#86efac' : G.bone}
      />

      <div className="mx-3 my-1 border-t" style={{ borderColor: 'rgba(55,70,90,0.35)' }} />

      {/* Dodge — keep burst green: meaningful buff state */}
      <StatRow
        icon="💨"
        label="Dodge"
        value={burstActive ? `${(effectiveDodge * 100).toFixed(3).replace(/\.?0+$/, '')}%` : `${(player.dodge * 100).toFixed(3).replace(/\.?0+$/, '')}%`}
        valueColor={burstActive ? '#86efac' : G.bone}
      />

      {/* Crit % */}
      <StatRow
        icon="🎯"
        label="Crit%"
        value={`${(totalCrit * 100).toFixed(3).replace(/\.?0+$/, '')}%`}
        sub={critSub}
        valueColor={gearCrit > 0 ? '#f87171' : G.bone}
      />

      {/* Crit × */}
      <StatRow
        icon="💥"
        label="Crit×"
        value={`×${totalCritDmg.toFixed(3).replace(/\.?0+$/, '')}`}
        sub={critDmgSub}
        valueColor={gearCritDmg > 0 || gemCritDmgMult > 1 ? '#fbbf24' : G.bone}
      />

      {/* Multi-hit % — appears once crit is maxed and multiHitPct starts growing */}
      {(player.multiHitPct ?? 0) > 0 && (() => {
        const mhPct    = player.multiHitPct ?? 0;
        const extraHits = Math.floor(mhPct / 100);
        const mhChancePct = ((totalCrit / 2) * 100).toFixed(1);
        const sub = extraHits > 0
          ? `chance ${mhChancePct}% · ×${extraHits} extra hit${extraHits !== 1 ? 's' : ''}`
          : `chance ${mhChancePct}% · ${(100 - mhPct % 100).toFixed(2)}% to first hit`;
        return (
          <StatRow
            icon="🌀"
            label="Multi-hit"
            value={`${mhPct.toFixed(2)}%`}
            sub={sub}
            valueColor="#c084fc"
          />
        );
      })()}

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

      {/* ── Gathering Bonuses (all sources) ─────────────────────────── */}
      {(() => {
        const ge        = (state.gatheringEquipment ?? {}) as GatheringEquipment;
        const { yieldMult, nodeFindMult, tierBonus } = computeGatheringBonuses(ge);
        const gearYieldPct = Math.round((yieldMult - 1) * 100);
        const gearFindPct  = Math.round((nodeFindMult - 1) * 100);
        const gearTierPct  = Math.round(tierBonus * 1000);

        const gUpg   = (state.zoneUpgrades ?? {})[12] ?? {};
        const levels = state.meadowNodeLevel ?? {};
        const NODE_TYPES = ['forest','mountain','quarry','fishing'] as const;
        type NT = typeof NODE_TYPES[number];
        const nodeInfo: Record<NT,{emoji:string;color:string;label:string}> = {
          forest:   { emoji:'🌲', color:'#4ade80', label:'Forest'   },
          mountain: { emoji:'⛰️', color:'#94a3b8', label:'Mountain' },
          quarry:   { emoji:'🪨', color:'#fb923c', label:'Quarry'   },
          fishing:  { emoji:'🐟', color:'#38bdf8', label:'Fishing'  },
        };

        const rushActive  = (state.meadowRushUntil ?? 0) > Date.now();
        const rushSecsLeft = rushActive ? Math.ceil(((state.meadowRushUntil ?? 0) - Date.now()) / 1000) : 0;
        const rageActive  = (state.gatherRagePotionTicksLeft ?? 0) > 0;
        const xpPotActive = (state.gatherPotionTicksLeft    ?? 0) > 0;
        const blitzActive = (state.gatherBlitzPotionTicksLeft ?? 0) > 0;
        const meadowPotActive = (state.meadowPotionExpiry ?? 0) > Date.now() && isMeadowWindowActive();

        return (
          <>
            <SectionHeader label="⛏️ Gathering Bonuses" />
            <div className="px-2 pb-2 flex flex-col gap-1.5">

              {/* ── Gear ── */}
              <div className="rounded px-2 py-1.5" style={{ background: 'rgba(16,30,10,0.85)', border: '1px solid rgba(163,230,53,0.18)', borderLeft: '3px solid rgba(163,230,53,0.5)' }}>
                <div className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(163,230,53,0.9)' }}>🎒 Gear</div>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { label: 'Yield',     value: gearYieldPct, icon: '🌾' },
                    { label: 'Node Find', value: gearFindPct,  icon: '🔍' },
                    { label: 'Tier Luck', value: gearTierPct,  icon: '✨' },
                  ] as const).map(({ label, value, icon }) => (
                    <div key={label} className="flex flex-col items-center rounded py-1" style={{ background: 'rgba(0,0,0,0.35)' }}>
                      <span className="text-xs leading-none mb-0.5">{icon}</span>
                      <span className="text-xs leading-none mb-0.5" style={{ color: G.boneDim }}>{label}</span>
                      <span className="text-[12px] font-black tabular-nums" style={{ color: value > 0 ? '#a3e635' : G.ash }}>
                        {value > 0 ? `+${value}%` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
                {gearYieldPct === 0 && gearFindPct === 0 && gearTierPct === 0 && (
                  <p className="text-xs mt-1" style={{ color: G.boneDim }}>no gathering gear equipped</p>
                )}
              </div>

              {/* ── Gathering Tower (per node type) ── */}
              <div className="rounded px-2 py-1.5" style={{ background: 'rgba(10,20,30,0.85)', border: '1px solid rgba(74,222,128,0.18)', borderLeft: '3px solid rgba(74,222,128,0.5)' }}>
                <div className="text-xs font-black uppercase tracking-widest mb-1.5" style={{ color: 'rgba(74,222,128,0.9)' }}>🌿 Gathering Tower</div>
                <div className="flex flex-col gap-1">
                  {NODE_TYPES.map(nt => {
                    const baseLv = (gUpg[`${nt}_base`] ?? 0) as number;
                    const twinLv = (gUpg[`${nt}_twin`] ?? 0) as number;
                    const zerkLv = (gUpg[`${nt}_zerk`] ?? 0) as number;
                    const veinLv = (gUpg[`${nt}_vein`] ?? 0) as number;
                    const lv     = Math.max(1, levels[nt] ?? 1);
                    const lvYield = (lv * 0.1).toFixed(1);
                    const ni = nodeInfo[nt];
                    return (
                      <div key={nt} className="rounded px-1.5 py-1" style={{ background: 'rgba(0,0,0,0.3)' }}>
                        <div className="flex items-center gap-1 mb-0.5">
                          <span className="text-xs">{ni.emoji}</span>
                          <span className="text-xs font-black uppercase tracking-wider" style={{ color: ni.color }}>{ni.label}</span>
                          <span className="ml-auto text-xs font-bold px-1 rounded" style={{ background: `${ni.color}22`, color: ni.color }}>Lv.{lv}</span>
                        </div>
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                          <span className="text-xs tabular-nums" style={{ color: baseLv > 0 ? '#4ade80' : '#374151' }}>
                            🌾 +{baseLv * 5}% yield
                          </span>
                          <span className="text-xs tabular-nums" style={{ color: Number(lvYield) > 0 ? '#86efac' : '#374151' }}>
                            📈 +{lvYield}% lvl
                          </span>
                          <span className="text-xs tabular-nums" style={{ color: twinLv > 0 ? '#fbbf24' : '#374151' }}>
                            ⚡ {(twinLv * 0.5).toFixed(1)}% twin
                          </span>
                          <span className="text-xs tabular-nums" style={{ color: zerkLv > 0 ? '#f97316' : '#374151' }}>
                            🔥 {(zerkLv * 0.3).toFixed(1)}% rush
                          </span>
                          <span className="text-xs tabular-nums" style={{ color: veinLv > 0 ? '#a78bfa' : '#374151' }}>
                            💎 +{(veinLv * 0.5).toFixed(1)}% rare
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Active buffs ── */}
              {(rushActive || rageActive || xpPotActive || blitzActive || meadowPotActive) && (
                <div className="rounded px-2 py-1.5" style={{ background: 'rgba(20,10,30,0.85)', border: '1px solid rgba(251,191,36,0.18)', borderLeft: '3px solid rgba(251,191,36,0.5)' }}>
                  <div className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(251,191,36,0.55)' }}>⚡ Active Buffs</div>
                  <div className="flex flex-col gap-0.5">
                    {rushActive && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: '#fde047' }}>🔥 Gather Rush</span>
                        <span className="text-xs font-black tabular-nums" style={{ color: '#fbbf24' }}>×2 yield · {rushSecsLeft}s</span>
                      </div>
                    )}
                    {rageActive && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: '#86efac' }}>⚗️ Rage Tonic</span>
                        <span className="text-xs font-black tabular-nums" style={{ color: '#86efac' }}>×{state.gatherRagePotionMult} · {(state.gatherRagePotionTicksLeft ?? 0).toLocaleString()} ticks</span>
                      </div>
                    )}
                    {xpPotActive && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: '#6ee7b7' }}>🧪 XP Tonic</span>
                        <span className="text-xs font-black tabular-nums" style={{ color: '#6ee7b7' }}>×{state.gatherPotionMult} XP · {(state.gatherPotionTicksLeft ?? 0).toLocaleString()} ticks</span>
                      </div>
                    )}
                    {blitzActive && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: '#c4b5fd' }}>💥 Blitz Tonic</span>
                        <span className="text-xs font-black tabular-nums" style={{ color: '#c4b5fd' }}>+{state.gatherBlitzPotionRolls} rolls · {(state.gatherBlitzPotionTicksLeft ?? 0).toLocaleString()} ticks</span>
                      </div>
                    )}
                    {meadowPotActive && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: '#4ade80' }}>🌿 Meadow Potion</span>
                        <span className="text-xs font-black tabular-nums" style={{ color: '#4ade80' }}>×2 yield (event active)</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          </>
        );
      })()}

      {/* ── Enchanting Skill ─────────────────────────────────────────── */}
      <SectionHeader label="✨ Enchanting" />
      <div className="px-2 pb-2 flex flex-col gap-1">
        {(() => {
          const encLvl     = player.enchanterLevel ?? 1;
          const successes  = encLvl - 1; // each successful enchant = +1 level
          const bonusPct   = ((encLvl - 1) * 0.25).toFixed(2);
          const enchantLog = (state.enchantLog ?? []);
          const recentSuccesses = enchantLog.filter(e => e.success).length;
          const recentFails     = enchantLog.filter(e => !e.success).length;
          return (
            <div
              className="rounded px-2 py-2"
              style={{
                background: G.rowBg,
                border: G.rowBdr,
                borderLeft: '3px solid rgba(192,132,252,0.55)',
              }}>
              {/* Level row */}
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-sm leading-none flex-shrink-0" style={{ filter: 'drop-shadow(0 0 4px #c084fc)' }}>✨</span>
                <span className="text-[12px] font-bold flex-1" style={{ color: G.bone }}>Enchanting</span>
                <span
                  className="text-[13px] font-black px-1.5 py-px rounded"
                  style={{ background: G.ash, color: '#c084fc', letterSpacing: '0.05em' }}
                >
                  Lv.{encLvl}
                </span>
              </div>
              {/* Stats grid */}
              <div className="grid grid-cols-3 gap-1">
                <div className="flex flex-col items-center rounded py-1" style={{ background: 'rgba(0,0,0,0.35)' }}>
                  <span className="text-xs leading-none mb-0.5" style={{ color: G.boneDim }}>Successes</span>
                  <span className="text-[13px] font-black tabular-nums" style={{ color: '#c084fc' }}>{successes}</span>
                </div>
                <div className="flex flex-col items-center rounded py-1" style={{ background: 'rgba(0,0,0,0.35)' }}>
                  <span className="text-xs leading-none mb-0.5" style={{ color: G.boneDim }}>Bonus %</span>
                  <span className="text-[13px] font-black tabular-nums" style={{ color: encLvl > 1 ? '#c084fc' : G.ash }}>
                    {encLvl > 1 ? `+${bonusPct}%` : '—'}
                  </span>
                </div>
                <div className="flex flex-col items-center rounded py-1" style={{ background: 'rgba(0,0,0,0.35)' }}>
                  <span className="text-xs leading-none mb-0.5" style={{ color: G.boneDim }}>Recent</span>
                  <span className="text-xs font-black tabular-nums" style={{ color: G.bone }}>
                    {recentSuccesses > 0 || recentFails > 0
                      ? <><span style={{ color: '#86efac' }}>{recentSuccesses}✓</span> <span style={{ color: '#f87171' }}>{recentFails}✗</span></>
                      : <span style={{ color: G.ash }}>—</span>}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}
        <p className="text-xs px-1" style={{ color: G.boneDim }}>Level up by succeeding at enchants in ✨ Enchant tab</p>
      </div>

    </div>
  );
}
