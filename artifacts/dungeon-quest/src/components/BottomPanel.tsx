import { useGame } from '@/game/GameContext';
import { WEAPONS, ARMORS, ACCESSORIES, POTION_COST, POTION_RESTORE, ZONES, spawnEnemy, spawnEnemyByName, ALL_ENEMY_TEMPLATES } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier } from '@/game/types';

function TargetingBar() {
  const { state, dispatch } = useGame();
  const { zone, maxZoneReached, defeatedEnemyNames, targetEnemyName } = state;

  function travelTo(zoneId: number) {
    const enemy = targetEnemyName
      ? spawnEnemyByName(targetEnemyName)
      : spawnEnemy(zoneId, 0);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }

  function toggleTarget(name: string) {
    dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: targetEnemyName === name ? null : name } });
  }

  // Maintain original zone order for display
  const unlockedZones = ZONES.filter(z => z.id <= maxZoneReached);
  // Maintain enemy unlock order (by first defeat)
  const defeatedTemplates = defeatedEnemyNames
    .map(n => ALL_ENEMY_TEMPLATES.find(t => t.name === n))
    .filter(Boolean) as typeof ALL_ENEMY_TEMPLATES;

  return (
    <div className="border-b border-border/50 pb-3 mb-3 flex flex-col gap-2">
      {/* Zone select */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground/70 uppercase tracking-widest flex-shrink-0">🗺 Zone</span>
        <div className="flex gap-1.5 flex-wrap">
          {unlockedZones.map(z => (
            <button
              key={z.id}
              onClick={() => travelTo(z.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all duration-150 active:scale-95
                ${zone.zoneId === z.id
                  ? 'bg-cyan-700/50 text-cyan-200 border-cyan-500/70 shadow-sm shadow-cyan-500/20'
                  : 'bg-slate-800/60 text-slate-400 border-slate-600/40 hover:bg-slate-700/60 hover:text-slate-200'
                }`}
            >
              {z.name}
            </button>
          ))}
          {maxZoneReached === 0 && defeatedEnemyNames.length === 0 && (
            <span className="text-xs text-muted-foreground/40 italic">Advance zones to unlock travel</span>
          )}
        </div>
      </div>

      {/* Enemy select / lock */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground/70 uppercase tracking-widest flex-shrink-0">🎯 Lock</span>
        <div className="flex gap-1.5 flex-wrap items-center">
          {/* "Any" = no lock */}
          <button
            onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: null } })}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all duration-150 active:scale-95
              ${targetEnemyName === null
                ? 'bg-slate-600/70 text-slate-100 border-slate-400/60'
                : 'bg-slate-800/40 text-slate-500 border-slate-700/40 hover:bg-slate-700/50 hover:text-slate-300'
              }`}
          >
            Any
          </button>
          {defeatedTemplates.map(t => (
            <button
              key={t.name}
              onClick={() => toggleTarget(t.name)}
              title={`Lock to ${t.name}`}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all duration-150 active:scale-95
                ${targetEnemyName === t.name
                  ? 'bg-amber-700/60 text-amber-200 border-amber-500/70 shadow-sm shadow-amber-500/20'
                  : 'bg-slate-800/60 text-slate-400 border-slate-600/40 hover:bg-slate-700/60 hover:text-slate-200'
                }`}
            >
              {t.emoji} {t.name}
            </button>
          ))}
          {defeatedEnemyNames.length === 0 && (
            <span className="text-xs text-muted-foreground/40 italic">Defeat enemies to unlock targeting</span>
          )}
        </div>
      </div>
    </div>
  );
}

function ShopSection() {
  const { state, dispatch } = useGame();
  const { player } = state;
  const currentWeaponTier = player.equipment.weaponTier;
  const currentArmorTier = player.equipment.armorTier;
  const currentAccessoryTier = player.equipment.accessoryTier;

  const nextWeapon = WEAPONS[currentWeaponTier + 1];
  const nextArmor = ARMORS[currentArmorTier + 1];
  const nextAccessory = ACCESSORIES[currentAccessoryTier + 1];
  const canBuyPotion = player.gold >= POTION_COST && player.hp < player.maxHp;

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border pb-1">
        🏪 Shop
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        {nextWeapon ? (
          <button
            onClick={() => dispatch({ type: 'BUY_WEAPON', payload: { tier: (currentWeaponTier + 1) as WeaponTier, cost: nextWeapon.cost } })}
            disabled={player.gold < nextWeapon.cost}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-900/20 border border-amber-700/30
              hover:bg-amber-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <span>{nextWeapon.emoji}</span>
              <div>
                <div className="text-xs font-bold text-amber-300 group-hover:text-amber-200">{nextWeapon.name}</div>
                <div className="text-xs text-muted-foreground">+{nextWeapon.attackBonus} ATK</div>
              </div>
            </div>
            <div className={`text-xs font-bold ${player.gold >= nextWeapon.cost ? 'text-amber-400' : 'text-muted-foreground'}`}>
              💰 {nextWeapon.cost}
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-900/10 border border-amber-700/20">
            <span>✨</span><div className="text-xs text-amber-300/60">Max weapon tier</div>
          </div>
        )}

        {nextArmor ? (
          <button
            onClick={() => dispatch({ type: 'BUY_ARMOR', payload: { tier: (currentArmorTier + 1) as ArmorTier, cost: nextArmor.cost } })}
            disabled={player.gold < nextArmor.cost}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-900/20 border border-blue-700/30
              hover:bg-blue-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <span>{nextArmor.emoji}</span>
              <div>
                <div className="text-xs font-bold text-blue-300 group-hover:text-blue-200">{nextArmor.name}</div>
                <div className="text-xs text-muted-foreground">+{nextArmor.defenseBonus} DEF</div>
              </div>
            </div>
            <div className={`text-xs font-bold ${player.gold >= nextArmor.cost ? 'text-amber-400' : 'text-muted-foreground'}`}>
              💰 {nextArmor.cost}
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-900/10 border border-blue-700/20">
            <span>🐲</span><div className="text-xs text-blue-300/60">Max armor tier</div>
          </div>
        )}

        {nextAccessory ? (
          <button
            onClick={() => dispatch({ type: 'BUY_ACCESSORY', payload: { tier: (currentAccessoryTier + 1) as AccessoryTier, cost: nextAccessory.cost } })}
            disabled={player.gold < nextAccessory.cost}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-violet-900/20 border border-violet-700/30
              hover:bg-violet-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <span>{nextAccessory.emoji}</span>
              <div>
                <div className="text-xs font-bold text-violet-300 group-hover:text-violet-200">{nextAccessory.name}</div>
                <div className="text-xs text-muted-foreground">+{nextAccessory.hpBonus} Max HP</div>
              </div>
            </div>
            <div className={`text-xs font-bold ${player.gold >= nextAccessory.cost ? 'text-amber-400' : 'text-muted-foreground'}`}>
              💰 {nextAccessory.cost}
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-900/10 border border-violet-700/20">
            <span>🏮</span><div className="text-xs text-violet-300/60">Max accessory tier</div>
          </div>
        )}

        <button
          onClick={() => dispatch({ type: 'BUY_POTION', payload: { cost: POTION_COST } })}
          disabled={!canBuyPotion}
          className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-900/20 border border-emerald-700/30
            hover:bg-emerald-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-left group"
        >
          <div className="flex items-center gap-2">
            <span>🧪</span>
            <div>
              <div className="text-xs font-bold text-emerald-300 group-hover:text-emerald-200">Health Potion</div>
              <div className="text-xs text-muted-foreground">Instantly restores +{POTION_RESTORE} HP</div>
            </div>
          </div>
          <div className={`text-xs font-bold ${canBuyPotion ? 'text-amber-400' : 'text-muted-foreground'}`}>
            💰 {POTION_COST}
          </div>
        </button>
      </div>
    </div>
  );
}

function GearSection() {
  const { state } = useGame();
  const { player } = state;
  const weapon = WEAPONS[player.equipment.weaponTier];
  const armor = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border pb-1">
        ⚔ Equipped Gear
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <div className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-card border border-border">
          <span className="text-xl">{weapon.emoji}</span>
          <div className="text-center">
            <div className="text-xs font-bold text-foreground leading-tight">{weapon.name}</div>
            <div className="text-xs text-amber-400">+{weapon.attackBonus} ATK</div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-card border border-border">
          <span className="text-xl">{armor.emoji}</span>
          <div className="text-center">
            <div className="text-xs font-bold text-foreground leading-tight">{armor.name}</div>
            <div className="text-xs text-blue-400">+{armor.defenseBonus} DEF</div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-card border border-border">
          <span className="text-xl">{accessory.emoji}</span>
          <div className="text-center">
            <div className="text-xs font-bold text-foreground leading-tight">{accessory.name}</div>
            <div className="text-xs text-violet-400">+{accessory.hpBonus} HP</div>
          </div>
        </div>
      </div>
      <div className="flex gap-4 justify-center text-xs text-muted-foreground">
        <span>ATK: <span className="text-amber-400 font-bold">{player.baseAttack + weapon.attackBonus}</span></span>
        <span>DEF: <span className="text-blue-400 font-bold">{player.baseDefense + armor.defenseBonus}</span></span>
        <span>MaxHP: <span className="text-violet-400 font-bold">{player.maxHp}</span></span>
      </div>
    </div>
  );
}

function KillsSection() {
  const { state } = useGame();
  const { player, zone } = state;
  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const killsToAdvance = zoneData.killsToAdvance;

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border pb-1">
        💀 Kill Tracker
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <div className="flex flex-col items-center justify-center px-3 py-2 rounded-lg bg-card border border-border">
          <div className="text-xl font-bold text-amber-400">{player.totalKills}</div>
          <div className="text-xs text-muted-foreground">Total Kills</div>
        </div>
        <div className="flex flex-col items-center justify-center px-3 py-2 rounded-lg bg-card border border-border">
          <div className="text-xl font-bold text-cyan-400">{zone.killsInZone}</div>
          <div className="text-xs text-muted-foreground">
            {killsToAdvance < Infinity ? `Zone (${killsToAdvance} to clear)` : 'Zone Kills'}
          </div>
        </div>
      </div>
      <div className="flex gap-3 justify-center text-xs text-muted-foreground">
        <span>🎯 Lv. {player.level}</span>
        <span>⚡ {player.xp}/{player.xpToNext} XP</span>
      </div>
    </div>
  );
}

export function BottomPanel() {
  return (
    <div className="border-t border-border bg-card/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 py-3">
        <TargetingBar />
        <div className="grid grid-cols-3 gap-6">
          <GearSection />
          <ShopSection />
          <KillsSection />
        </div>
      </div>
    </div>
  );
}
