import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES } from '@/game/data';
import { getTotalAttack, getTotalDefense } from '@/game/engine';
import { HpBar } from './HpBar';
import { fmtN } from '@/lib/utils';

function fmtC(n: number): string {
  if (n >= 1_000_000_000_000) return (n / 1_000_000_000_000).toFixed(1).replace(/\.0$/, '') + 'T';
  if (n >= 1_000_000_000)     return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (n >= 1_000_000)         return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 10_000)            return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return fmtN(n);
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      className="px-3 pt-2 pb-0.5 text-[11px] font-semibold uppercase tracking-widest border-b"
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
    <div className="flex items-center px-3 py-[3px]">
      <span className="text-sm mr-1.5 flex-shrink-0 w-4 text-center leading-none">{icon}</span>
      <span className="text-[12px] flex-1 leading-tight" style={{ color: '#94a3b8' }}>{label}</span>
      <span
        className="text-[12px] font-bold tabular-nums"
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

  const weaponBonus = weapon?.attackBonus ?? 0;
  const armorBonus  = armor?.defenseBonus ?? 0;
  const atkBonus    = state.atkBonusExpiry && Date.now() < state.atkBonusExpiry ? 50 : 0;
  const baseAtk     = getTotalAttack(player, weaponBonus) + atkBonus;
  const rageActive      = !!(state.rageExpiry && state.rageExpiry > Date.now());
  const rageLvl         = state.rageLevel ?? 1;
  const rageMult        = rageActive ? (1 + (5 + (rageLvl - 1) * 0.1) / 100) : 1;
  const totalAtk        = Math.floor(baseAtk * rageMult);
  const ironskinActive  = !!(state.ironskinExpiry && state.ironskinExpiry > Date.now());
  const ironskinLvl     = state.ironskinLevel ?? 1;
  const ironskinMult    = ironskinActive ? (1 + (5 + (ironskinLvl - 1) * 0.1) / 100) : 1;
  const totalDef        = Math.floor(getTotalDefense(player, armorBonus) * ironskinMult);
  const burstActive     = !!(state.burstExpiry && state.burstExpiry > Date.now());
  const burstLvl        = state.burstLevel ?? 1;
  const burstDodgeMult  = burstActive ? (1 + (5 + (burstLvl - 1) * 0.1) / 100) : 1;
  const effectiveDodge  = Math.min(0.80, player.dodge * burstDodgeMult);

  return (
    <div
      className="flex flex-col h-full overflow-y-auto"
      style={{
        background: '#0d1117',
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(255,255,255,0.06) transparent',
      }}
    >
      <SectionHeader label="Stats" />

      <div className="px-3 pt-1 pb-1.5">
        <div className="flex justify-between text-[11px] mb-1" style={{ color: '#94a3b8' }}>
          <span>XP</span>
          <span className="tabular-nums">{fmtC(player.xp)} / {fmtC(player.xpToNext)}</span>
        </div>
        <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
      </div>

      <div className="mx-3 my-0.5 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }} />

      <StatRow icon={rageActive ? '🔥' : '⚔'} label="ATK" value={rageActive ? `${fmtC(totalAtk)} (+${(5 + (rageLvl - 1) * 0.1).toFixed(1)}%)` : fmtC(totalAtk)} valueColor={rageActive ? '#f87171' : '#ffffff'} />
      <StatRow icon={ironskinActive ? '🔵' : '🛡'} label="DEF" value={ironskinActive ? `${fmtC(totalDef)} (+${(5 + (ironskinLvl - 1) * 0.1).toFixed(1)}%)` : fmtC(totalDef)} valueColor={ironskinActive ? '#60a5fa' : '#ffffff'} />
      <StatRow icon={burstActive ? '🟢' : '⚡'} label="Agil" value={burstActive ? `${player.agility} (+${(5 + (burstLvl - 1) * 0.1).toFixed(1)}% Dodge)` : String(player.agility)} valueColor={burstActive ? '#86efac' : '#ffffff'} />

      <div className="mx-3 my-1 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }} />

      <StatRow icon="💨"  label="Dodge"  value={burstActive ? `${(effectiveDodge * 100).toFixed(1)}%` : `${Math.round(player.dodge * 100)}%`} valueColor={burstActive ? '#86efac' : '#ffffff'} />
      <StatRow icon="🎯"  label="Crit%"  value={`${Math.round(player.critChance * 100)}%`} valueColor="#ffffff" />
      <StatRow icon="💥"  label="Crit×"  value={`×${player.critDamage.toFixed(1)}`}        valueColor="#ffffff" />

      <SectionHeader label="Resources" />

      <StatRow icon="🏰"  label="Fort."  value={`Lv.${sfLevel}`}  valueColor="#38bdf8" />
      <StatRow icon="🌲"  label="Wood"   value={fmtC(wood)}        valueColor="#86efac" />
      <StatRow icon="⛰"   label="Ore"    value={fmtC(ore)}         valueColor="#cbd5e1" />
      <StatRow icon="🪨"  label="Stone"  value={fmtC(stone)}       valueColor="#fdba74" />
      <StatRow icon="🐟"  label="Fish"   value={fmtC(fish)}        valueColor="#67e8f9" />

      <SectionHeader label="Equip" />

      <div className="px-3 py-1.5 flex flex-col gap-1">
        <GearRow slot="W" name={weapon.name}    bonus={`+${fmtC(weapon.attackBonus)} ATK`}      bonusColor="#f59e0b" />
        <GearRow slot="A" name={armor.name}     bonus={`+${fmtC(armor.defenseBonus)} DEF`}      bonusColor="#60a5fa" />
        {player.equipment.accessoryTier > 0 && (
          <GearRow slot="J" name={accessory.name} bonus={`+${fmtC(accessory.hpBonus)} HP`}      bonusColor="#34d399" />
        )}
      </div>

    </div>
  );
}

function GearRow({ slot, name, bonus, bonusColor }: { slot: string; name: string; bonus: string; bonusColor: string }) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <span
        className="flex-shrink-0 w-4 h-4 flex items-center justify-center rounded text-[10px] font-black leading-none"
        style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
      >
        {slot}
      </span>
      <span className="font-bold tabular-nums" style={{ color: bonusColor }}>{bonus}</span>
    </div>
  );
}
