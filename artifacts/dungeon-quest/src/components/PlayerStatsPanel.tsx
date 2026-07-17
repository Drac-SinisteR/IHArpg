import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES } from '@/game/data';
import { HpBar } from './HpBar';
import { fmtN } from '@/lib/utils';

function StatRow({ icon, label, value, color }: { icon: string; label: string; value: string | number; color?: string }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-xs text-slate-400 flex items-center gap-1">
        <span>{icon}</span>
        {label}
      </span>
      <span className={`text-xs font-bold tabular-nums ${color ?? 'text-white'}`}>{value}</span>
    </div>
  );
}

export function PlayerStatsPanel() {
  const { state } = useGame();
  const { player } = state;

  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const sfLevel   = state.skyFortressLevel ?? 0;
  const wood  = state.meadowResources?.forest   ?? 0;
  const ore   = state.meadowResources?.mountain ?? 0;
  const stone = state.meadowResources?.quarry   ?? 0;
  const fish  = state.meadowResources?.fishing  ?? 0;

  return (
    <div
      className="flex flex-col h-full overflow-y-auto"
      style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
    >
      {/* YOUR STATS heading */}
      <div
        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] border-b"
        style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
      >
        Your Stats
      </div>

      <div className="px-3 py-2 flex flex-col gap-0.5">
        <StatRow icon="⚔" label="Attack"   value={fmtN(player.baseAttack + (weapon?.attackBonus ?? 0))}  color="text-amber-400" />
        <StatRow icon="🛡" label="Defense"  value={fmtN(player.baseDefense + (armor?.defenseBonus ?? 0))} color="text-blue-400" />
        <StatRow icon="🧪" label="Potions"  value={fmtN(player.potions)}  color="text-emerald-400" />
        <StatRow icon="⚡" label="Agility"  value={player.agility ?? 3}   color="text-emerald-300" />

        <div className="border-t border-white/5 my-1" />

        <StatRow icon="💨" label="Dodge"     value={`${Math.round((player.dodge ?? 0.03) * 100)}%`}       color="text-cyan-400" />
        <StatRow icon="🎯" label="Crit Chance" value={`${Math.round((player.critChance ?? 0.05) * 100)}%`} color="text-yellow-400" />
        <StatRow icon="💥" label="Crit Dmg"  value={`×${(player.critDamage ?? 1.5).toFixed(1)}`}          color="text-orange-400" />
      </div>

      {/* Gear */}
      <div
        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] border-t border-b"
        style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
      >
        Equipment
      </div>
      <div className="px-3 py-2 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-xs">
          <span>{weapon.emoji}</span>
          <span className="text-amber-100 truncate">{weapon.name}</span>
          <span className="text-amber-400 font-bold ml-auto flex-shrink-0">+{fmtN(weapon.attackBonus)} ATK</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <span>{armor.emoji}</span>
          <span className="text-blue-100 truncate">{armor.name}</span>
          <span className="text-blue-400 font-bold ml-auto flex-shrink-0">+{fmtN(armor.defenseBonus)} DEF</span>
        </div>
        {player.equipment.accessoryTier > 0 && (
          <div className="flex items-center gap-1.5 text-xs">
            <span>{accessory.emoji}</span>
            <span className="text-emerald-100 truncate">{accessory.name}</span>
            <span className="text-emerald-400 font-bold ml-auto flex-shrink-0">+{fmtN(accessory.hpBonus)} HP</span>
          </div>
        )}
      </div>

      {/* Resources */}
      <div
        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] border-t border-b"
        style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
      >
        Resources
      </div>
      <div className="px-3 py-2 flex flex-col gap-0.5">
        <StatRow icon="🏰" label="Fortress" value={`Lv.${sfLevel}`}   color="text-sky-300" />
        <StatRow icon="🌲" label="Wood"     value={fmtN(wood)}        color="text-emerald-300" />
        <StatRow icon="⛰" label="Ore"      value={fmtN(ore)}         color="text-slate-200" />
        <StatRow icon="🪨" label="Stone"    value={fmtN(stone)}       color="text-orange-300" />
        <StatRow icon="🐟" label="Fish"     value={fmtN(fish)}        color="text-cyan-300" />
      </div>

      {/* HP + XP bars */}
      <div className="px-3 py-2 flex flex-col gap-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <div>
          <div className="flex justify-between text-xs text-white mb-1">
            <span className="font-semibold">❤ HP</span>
            <span className="font-mono tabular-nums text-slate-300">{fmtN(player.hp)}/{fmtN(player.maxHp)}</span>
          </div>
          <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
        </div>
        <div>
          <div className="flex justify-between text-xs text-white mb-1">
            <span className="font-semibold">✨ XP</span>
            <span className="font-mono tabular-nums text-slate-300">{fmtN(player.xp)}/{fmtN(player.xpToNext)}</span>
          </div>
          <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
        </div>
      </div>
    </div>
  );
}
