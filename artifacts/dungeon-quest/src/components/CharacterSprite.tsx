import { useMemo } from 'react';
import type { EnemyCategory } from '@/game/types';

interface PlayerSpriteProps {
  weaponTier: number;
  phase: string;
  isDead?: boolean;
}

interface EnemySpriteProps {
  emoji: string;
  category: EnemyCategory;
  phase: string;
  isDead?: boolean;
}

function getSpriteClass(phase: string, isDead: boolean, isEnemy: boolean) {
  if (isDead) return 'sprite-dying';
  if (isEnemy) {
    if (phase === 'enemy-attacking') return 'sprite-attacking-left';
    if (phase === 'player-attacking') return 'sprite-hurting';
    return 'sprite-idle';
  } else {
    if (phase === 'player-attacking') return 'sprite-attacking';
    if (phase === 'enemy-attacking') return 'sprite-hurting';
    return 'sprite-idle';
  }
}

const PLAYER_EMOJI_BY_TIER = ['🧑', '🧑', '🗡️', '⚔️', '🛡️'];
const PLAYER_BODY_BY_TIER = [
  'text-slate-400',
  'text-amber-700',
  'text-slate-300',
  'text-blue-400',
  'text-purple-400',
];

export function PlayerSprite({ weaponTier, phase, isDead = false }: PlayerSpriteProps) {
  const spriteClass = getSpriteClass(phase, isDead, false);
  const bodyColor = PLAYER_BODY_BY_TIER[Math.min(weaponTier, PLAYER_BODY_BY_TIER.length - 1)];

  return (
    <div className={`relative flex flex-col items-center gap-1 ${spriteClass}`}>
      <div className="relative">
        <div className="text-[72px] leading-none select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
          🧙‍♂️
        </div>
        {weaponTier > 0 && (
          <div
            className={`absolute -right-2 bottom-1 text-2xl ${bodyColor} drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}
          >
            {PLAYER_EMOJI_BY_TIER[weaponTier]}
          </div>
        )}
        {isDead && (
          <div className="absolute inset-0 flex items-center justify-center text-4xl">💀</div>
        )}
      </div>
      <div
        className="w-14 h-1.5 rounded-full opacity-40"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.6) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}

const CATEGORY_GLOW: Record<EnemyCategory, string> = {
  beast: 'drop-shadow-[0_0_12px_rgba(34,197,94,0.5)]',
  humanoid: 'drop-shadow-[0_0_12px_rgba(239,68,68,0.5)]',
  undead: 'drop-shadow-[0_0_12px_rgba(139,92,246,0.5)]',
  demon: 'drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]',
};

export function EnemySprite({ emoji, category, phase, isDead = false }: EnemySpriteProps) {
  const spriteClass = getSpriteClass(phase, isDead, true);
  const glow = CATEGORY_GLOW[category];

  const scale = useMemo(() => 0.9 + Math.random() * 0.2, [emoji]);

  return (
    <div className={`relative flex flex-col items-center gap-1 ${spriteClass}`}>
      <div className="relative">
        <div
          className={`text-[72px] leading-none select-none ${glow}`}
          style={{ transform: `scale(${scale})`, display: 'inline-block' }}
        >
          {emoji}
        </div>
        {isDead && (
          <div className="absolute inset-0 flex items-center justify-center text-4xl">💀</div>
        )}
      </div>
      <div
        className="w-14 h-1.5 rounded-full opacity-30"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.5) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
