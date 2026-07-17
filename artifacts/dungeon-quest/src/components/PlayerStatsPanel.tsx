import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES } from '@/game/data';
import { HpBar } from './HpBar';
import { fmtN } from '@/lib/utils';

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-widest border-b"
      style={{ color: '#94a3b8', borderColor: 'rgba(255,255,255,0.06)' }}
    >
      {label}
    </div>
  );
}

function StatRow({
  icon, label, value, valueColor,
}: { icon: string; label: string; value: string | number; valueColor?: string }) {
  return (
    <div className="flex items-center px-4 py-[5px]">
      <span className="text-base mr-2 flex-shrink-0 w-5 text-center leading-none">{icon}</span>
      <span className="text-[12px] flex-1" style={{ color: '#94a3b8' }}>{label}</span>
      <span
        className="text-[13px] font-bold tabular-nums"
        style={{ color: valueColor ?? '#e2e8f0' }}
      >
        {value}
      </span>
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

  const totalAtk = player.baseAttack + (weapon?.attackBonus ?? 0);
  const totalDef = player.baseDefense + (armor?.defenseBonus ?? 0);

  return (
    <div
      className="flex flex-col h-full overflow-y-auto"
      style={{
        background: '#0d1117',
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(255,255,255,0.06) transparent',
      }}
    >
      <SectionHeader label="Your Stats" />

      {/* HP + XP bars */}
      <div className="px-4 pt-1 pb-2">
        <div className="mb-2">
          <div className="flex justify-between text-[11px] mb-1" style={{ color: '#94a3b8' }}>
            <span>HP</span>
            <span className="tabular-nums" style={{ color: '#94a3b8' }}>{fmtN(player.hp)} / {fmtN(player.maxHp)}</span>
          </div>
          <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
        </div>
        <div>
          <div className="flex justify-between text-[11px] mb-1" style={{ color: '#94a3b8' }}>
            <span>XP</span>
            <span className="tabular-nums" style={{ color: '#94a3b8' }}>{fmtN(player.xp)} / {fmtN(player.xpToNext)}</span>
          </div>
          <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
        </div>
      </div>

      <div className="mx-4 my-0.5 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }} />

      <StatRow icon="⚔" label="Attack"   value={fmtN(totalAtk)}                           valueColor="#ffffff" />
      <StatRow icon="🛡" label="Defense"  value={fmtN(totalDef)}                           valueColor="#ffffff" />
      <StatRow icon="🧪" label="Potions"  value={fmtN(player.potions)}                     valueColor="#ffffff" />
      <StatRow icon="⚡" label="Agility"  value={player.agility}                           valueColor="#ffffff" />

      <div className="mx-4 my-1.5 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }} />

      <StatRow icon="💨" label="Dodge"   value={`${Math.round(player.dodge * 100)}%`}      valueColor="#ffffff" />
      <StatRow icon="🎯" label="Crit C"  value={`${Math.round(player.critChance * 100)}%`} valueColor="#ffffff" />
      <StatRow icon="💥" label="Crit D"  value={`×${player.critDamage.toFixed(1)}`}        valueColor="#ffffff" />

      <SectionHeader label="Resources" />

      <StatRow icon="🏰" label="Fortress"   value={`Lv. ${sfLevel}`}  valueColor="#38bdf8" />
      <StatRow icon="🌲" label="Wood"       value={fmtN(wood)}        valueColor="#86efac" />
      <StatRow icon="⛰" label="Ore"        value={fmtN(ore)}         valueColor="#cbd5e1" />
      <StatRow icon="🪨" label="Stone"      value={fmtN(stone)}       valueColor="#fdba74" />
      <StatRow icon="🐟" label="Fish"       value={fmtN(fish)}        valueColor="#67e8f9" />

      <SectionHeader label="Equipment" />

      <div className="px-4 py-2 flex flex-col gap-1.5">
        <GearRow emoji={weapon.emoji} name={weapon.name} bonus={`+${fmtN(weapon.attackBonus)} ATK`} bonusColor="#f59e0b" />
        <GearRow emoji={armor.emoji}  name={armor.name}  bonus={`+${fmtN(armor.defenseBonus)} DEF`} bonusColor="#60a5fa" />
        {player.equipment.accessoryTier > 0 && (
          <GearRow emoji={accessory.emoji} name={accessory.name} bonus={`+${fmtN(accessory.hpBonus)} HP`} bonusColor="#34d399" />
        )}
      </div>

      {/* View Full Stats CTA */}
      <div className="px-4 pb-4 mt-auto pt-2">
        <button
          className="w-full py-2 rounded text-[11px] font-semibold border transition-all"
          style={{
            background: 'transparent',
            borderColor: 'rgba(255,255,255,0.1)',
            color: '#94a3b8',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#e2e8f0'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.2)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#64748b'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)'; }}
          onClick={() => {}}
        >
          View Full Stats
        </button>
      </div>
    </div>
  );
}

function GearRow({ emoji, name, bonus, bonusColor }: { emoji: string; name: string; bonus: string; bonusColor: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="flex-shrink-0">{emoji}</span>
      <span className="flex-1 truncate" style={{ color: '#94a3b8' }}>{name}</span>
      <span className="font-bold flex-shrink-0" style={{ color: bonusColor }}>{bonus}</span>
    </div>
  );
}
