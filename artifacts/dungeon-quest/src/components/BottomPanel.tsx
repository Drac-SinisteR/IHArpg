import { useGame } from '@/game/GameContext';
import { WEAPONS, ARMORS, ACCESSORIES, POTION_COST, POTION_RESTORE, ZONES, spawnEnemy, spawnEnemyByName, ALL_ENEMY_TEMPLATES } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier } from '@/game/types';

/* ── tiny chip button ─────────────────────────────────────────────── */
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-2 py-0.5 rounded text-xs font-semibold border transition-all duration-100 active:scale-95 whitespace-nowrap
        ${active
          ? 'bg-cyan-700/60 text-cyan-100 border-cyan-500/70'
          : 'bg-slate-800/60 text-slate-400 border-slate-600/40 hover:text-slate-200 hover:bg-slate-700/50'
        }`}
    >
      {children}
    </button>
  );
}

/* ── shop buy button ──────────────────────────────────────────────── */
function BuyBtn({
  label, sub, cost, canAfford, maxed, maxLabel, onClick,
}: {
  label: string; sub: string; cost: number; canAfford: boolean; maxed: boolean; maxLabel: string; onClick: () => void;
}) {
  if (maxed) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/30 border border-slate-700/30 opacity-50">
        <span className="text-sm leading-none">{maxLabel}</span>
        <span className="text-xs text-muted-foreground">Max</span>
      </div>
    );
  }
  return (
    <button
      onClick={onClick}
      disabled={!canAfford}
      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border
        bg-slate-800/50 border-slate-600/40
        hover:bg-slate-700/60 hover:border-slate-500/50
        disabled:opacity-35 disabled:cursor-not-allowed
        transition-all duration-100 active:scale-95 text-left w-full"
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-200 leading-tight truncate">{label}</div>
        <div className="text-xs text-muted-foreground leading-tight">{sub}</div>
      </div>
      <div className={`text-xs font-bold flex-shrink-0 ${canAfford ? 'text-amber-400' : 'text-slate-500'}`}>
        {cost}💰
      </div>
    </button>
  );
}

/* ── main panel ───────────────────────────────────────────────────── */
export function BottomPanel() {
  const { state, dispatch } = useGame();
  const { player, zone, maxZoneReached, defeatedEnemyNames, targetEnemyName } = state;

  const weapon     = WEAPONS[player.equipment.weaponTier];
  const armor      = ARMORS[player.equipment.armorTier];
  const accessory  = ACCESSORIES[player.equipment.accessoryTier];
  const nextWeapon    = WEAPONS[player.equipment.weaponTier + 1];
  const nextArmor     = ARMORS[player.equipment.armorTier + 1];
  const nextAccessory = ACCESSORIES[player.equipment.accessoryTier + 1];
  const zoneData   = ZONES[zone.zoneId] ?? ZONES[0];
  const ktaFinite  = zoneData.killsToAdvance < Infinity;

  const unlockedZones = ZONES.filter(z => z.id <= maxZoneReached);
  const defeatedTemplates = defeatedEnemyNames
    .map(n => ALL_ENEMY_TEMPLATES.find(t => t.name === n))
    .filter(Boolean) as typeof ALL_ENEMY_TEMPLATES;

  function travelTo(zoneId: number) {
    const enemy = targetEnemyName ? spawnEnemyByName(targetEnemyName) : spawnEnemy(zoneId, 0);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }
  function toggleTarget(name: string) {
    dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: targetEnemyName === name ? null : name } });
  }

  return (
    <div className="border-t border-border bg-card/95 backdrop-blur-sm flex-shrink-0">
      <div className="max-w-6xl mx-auto px-4 py-2 grid grid-cols-3 gap-5">

        {/* ── LEFT: gear + targeting ─────────────────────────── */}
        <div className="flex flex-col gap-1.5">
          {/* Gear row */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-muted-foreground/60 flex-shrink-0">⚔ Gear</span>
            <span className="font-semibold text-amber-300/80">{weapon.emoji}{weapon.name}</span>
            <span className="text-muted-foreground/40">·</span>
            <span className="font-semibold text-blue-300/80">{armor.emoji}{armor.name}</span>
            <span className="text-muted-foreground/40">·</span>
            <span className="font-semibold text-violet-300/80">{accessory.emoji}</span>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>ATK <span className="text-amber-400 font-bold">{player.baseAttack + weapon.attackBonus}</span></span>
            <span>DEF <span className="text-blue-400 font-bold">{player.baseDefense + armor.defenseBonus}</span></span>
            <span>HP <span className="text-violet-400 font-bold">{player.maxHp}</span></span>
            <span>💰 <span className="text-amber-300 font-bold">{player.gold}</span></span>
          </div>

          {/* Divider */}
          <div className="border-t border-border/40" />

          {/* Zone chips */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-xs text-muted-foreground/50 flex-shrink-0">🗺</span>
            {unlockedZones.length > 1 ? unlockedZones.map(z => (
              <Chip key={z.id} active={zone.zoneId === z.id} onClick={() => travelTo(z.id)}>
                {z.name.split(' ')[0]}
              </Chip>
            )) : (
              <span className="text-xs text-muted-foreground/40 italic">Clear zones to unlock travel</span>
            )}
          </div>

          {/* Lock chips */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-xs text-muted-foreground/50 flex-shrink-0">🎯</span>
            <Chip active={targetEnemyName === null} onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: null } })}>
              Any
            </Chip>
            {defeatedTemplates.map(t => (
              <Chip key={t.name} active={targetEnemyName === t.name} onClick={() => toggleTarget(t.name)}>
                {t.emoji} {t.name}
              </Chip>
            ))}
            {defeatedTemplates.length === 0 && (
              <span className="text-xs text-muted-foreground/40 italic">Defeat enemies to unlock</span>
            )}
          </div>
        </div>

        {/* ── CENTER: shop 2×2 ───────────────────────────────── */}
        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest">🏪 Shop</div>
          <div className="grid grid-cols-2 gap-1.5">
            <BuyBtn
              label={nextWeapon ? nextWeapon.name : weapon.name}
              sub={nextWeapon ? `+${nextWeapon.attackBonus} ATK` : `+${weapon.attackBonus} ATK`}
              cost={nextWeapon?.cost ?? 0}
              canAfford={!!nextWeapon && player.gold >= nextWeapon.cost}
              maxed={!nextWeapon}
              maxLabel="✨"
              onClick={() => nextWeapon && dispatch({ type: 'BUY_WEAPON', payload: { tier: (player.equipment.weaponTier + 1) as WeaponTier, cost: nextWeapon.cost } })}
            />
            <BuyBtn
              label={nextArmor ? nextArmor.name : armor.name}
              sub={nextArmor ? `+${nextArmor.defenseBonus} DEF` : `+${armor.defenseBonus} DEF`}
              cost={nextArmor?.cost ?? 0}
              canAfford={!!nextArmor && player.gold >= nextArmor.cost}
              maxed={!nextArmor}
              maxLabel="🐲"
              onClick={() => nextArmor && dispatch({ type: 'BUY_ARMOR', payload: { tier: (player.equipment.armorTier + 1) as ArmorTier, cost: nextArmor.cost } })}
            />
            <BuyBtn
              label={nextAccessory ? nextAccessory.name : accessory.name}
              sub={nextAccessory ? `+${nextAccessory.hpBonus} MaxHP` : `+${accessory.hpBonus} MaxHP`}
              cost={nextAccessory?.cost ?? 0}
              canAfford={!!nextAccessory && player.gold >= nextAccessory.cost}
              maxed={!nextAccessory}
              maxLabel="🏮"
              onClick={() => nextAccessory && dispatch({ type: 'BUY_ACCESSORY', payload: { tier: (player.equipment.accessoryTier + 1) as AccessoryTier, cost: nextAccessory.cost } })}
            />
            <BuyBtn
              label="Health Potion"
              sub={`+${POTION_RESTORE} HP instantly`}
              cost={POTION_COST}
              canAfford={player.gold >= POTION_COST && player.hp < player.maxHp}
              maxed={false}
              maxLabel=""
              onClick={() => dispatch({ type: 'BUY_POTION', payload: { cost: POTION_COST } })}
            />
          </div>
        </div>

        {/* ── RIGHT: kill tracker + progress ─────────────────── */}
        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest">💀 Progress</div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <div className="flex flex-col">
              <span className="text-muted-foreground/60">Total kills</span>
              <span className="text-2xl font-bold text-amber-400 leading-tight">{player.totalKills}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-muted-foreground/60">Zone kills</span>
              <span className="text-2xl font-bold text-cyan-400 leading-tight">{zone.killsInZone}</span>
            </div>
          </div>

          {/* Zone progress bar */}
          {ktaFinite && (
            <div>
              <div className="flex justify-between text-xs text-muted-foreground/50 mb-0.5">
                <span>{zoneData.name}</span>
                <span>{zone.killsInZone}/{zoneData.killsToAdvance} to advance</span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                <div
                  className="h-full bg-cyan-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (zone.killsInZone / zoneData.killsToAdvance) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Level + XP */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground/70">
            <span>Lv <span className="text-foreground font-bold">{player.level}</span></span>
            <span>XP <span className="text-violet-400 font-bold">{player.xp}/{player.xpToNext}</span></span>
            <span>🧪 ×{player.potions}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
