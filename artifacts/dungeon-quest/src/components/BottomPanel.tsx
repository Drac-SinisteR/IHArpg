import { useGame } from '@/game/GameContext';
import { WEAPONS, ARMORS, ACCESSORIES, POTION_COST, MAX_POTIONS, ZONES } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier } from '@/game/types';

function ShopSection() {
  const { state, dispatch } = useGame();
  const { player } = state;
  const currentWeaponTier = player.equipment.weaponTier;
  const currentArmorTier = player.equipment.armorTier;
  const currentAccessoryTier = player.equipment.accessoryTier;

  const nextWeapon = WEAPONS[currentWeaponTier + 1];
  const nextArmor = ARMORS[currentArmorTier + 1];
  const nextAccessory = ACCESSORIES[currentAccessoryTier + 1];
  const canBuyPotion = player.gold >= POTION_COST && player.potions < MAX_POTIONS;

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border pb-1">
        🏪 Shop
      </div>

      <div className="grid grid-cols-1 gap-1.5">
        {/* Next Weapon */}
        {nextWeapon ? (
          <button
            onClick={() => dispatch({ type: 'BUY_WEAPON', payload: { tier: (currentWeaponTier + 1) as WeaponTier, cost: nextWeapon.cost } })}
            disabled={player.gold < nextWeapon.cost}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-900/20 border border-amber-700/30
              hover:bg-amber-900/40 disabled:opacity-40 disabled:cursor-not-allowed
              transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">{nextWeapon.emoji}</span>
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
            <span className="text-base">✨</span>
            <div className="text-xs text-amber-300/60">Max weapon tier reached</div>
          </div>
        )}

        {/* Next Armor */}
        {nextArmor ? (
          <button
            onClick={() => dispatch({ type: 'BUY_ARMOR', payload: { tier: (currentArmorTier + 1) as ArmorTier, cost: nextArmor.cost } })}
            disabled={player.gold < nextArmor.cost}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-900/20 border border-blue-700/30
              hover:bg-blue-900/40 disabled:opacity-40 disabled:cursor-not-allowed
              transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">{nextArmor.emoji}</span>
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
            <span className="text-base">🐲</span>
            <div className="text-xs text-blue-300/60">Max armor tier reached</div>
          </div>
        )}

        {/* Next Accessory */}
        {nextAccessory ? (
          <button
            onClick={() => dispatch({ type: 'BUY_ACCESSORY', payload: { tier: (currentAccessoryTier + 1) as AccessoryTier, cost: nextAccessory.cost } })}
            disabled={player.gold < nextAccessory.cost}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-violet-900/20 border border-violet-700/30
              hover:bg-violet-900/40 disabled:opacity-40 disabled:cursor-not-allowed
              transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">{nextAccessory.emoji}</span>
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
            <span className="text-base">🏮</span>
            <div className="text-xs text-violet-300/60">Max accessory tier reached</div>
          </div>
        )}

        {/* Health Potion */}
        <button
          onClick={() => dispatch({ type: 'BUY_POTION', payload: { cost: POTION_COST } })}
          disabled={!canBuyPotion}
          className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-900/20 border border-emerald-700/30
            hover:bg-emerald-900/40 disabled:opacity-40 disabled:cursor-not-allowed
            transition-all text-left group"
        >
          <div className="flex items-center gap-2">
            <span className="text-base">🧪</span>
            <div>
              <div className="text-xs font-bold text-emerald-300 group-hover:text-emerald-200">Health Potion</div>
              <div className="text-xs text-muted-foreground">+40 HP ({player.potions}/{MAX_POTIONS})</div>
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
  const totalAttack = player.baseAttack + weapon.attackBonus;
  const totalDefense = player.baseDefense + armor.defenseBonus;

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
        <span>ATK: <span className="text-amber-400 font-bold">{totalAttack}</span></span>
        <span>DEF: <span className="text-blue-400 font-bold">{totalDefense}</span></span>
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
        <div className="grid grid-cols-3 gap-6">
          <GearSection />
          <ShopSection />
          <KillsSection />
        </div>
      </div>
    </div>
  );
}
