import { useMemo } from 'react';
import type { EnemyCategory } from '@/game/types';

interface PlayerSpriteProps {
  weaponTier: number;
  isDead?: boolean;
  phase?: string;
  heroImage?: string | null;
  onUpload?: (file: File) => void;
}

interface EnemySpriteProps {
  emoji: string;
  category: EnemyCategory;
  phase: string;
  isDead?: boolean;
}

function getSpriteClass(phase: string, isDead: boolean) {
  if (isDead) return 'sprite-dying';
  if (phase === 'enemy-attacking') return 'sprite-attacking-left';
  if (phase === 'player-attacking') return 'sprite-hurting';
  return 'sprite-idle';
}

const PLAYER_EMOJI_BY_TIER = ['🧑', '🧑', '🗡️', '⚔️', '🛡️'];
const PLAYER_BODY_BY_TIER = [
  'text-slate-400', 'text-amber-700', 'text-slate-300', 'text-blue-400', 'text-purple-400',
];

export function PlayerSprite({ weaponTier, isDead = false, heroImage, onUpload }: PlayerSpriteProps) {
  const bodyColor = PLAYER_BODY_BY_TIER[Math.min(weaponTier, PLAYER_BODY_BY_TIER.length - 1)];

  return (
    <div className="relative flex flex-col items-center gap-1">
      <div className="relative">
        {heroImage ? (
          <img
            src={heroImage}
            alt="Hero"
            className="w-[144px] h-[144px] rounded-lg object-cover select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
          />
        ) : (
          <div className="text-[144px] leading-none select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
            🧙‍♂️
          </div>
        )}
        {weaponTier > 0 && !heroImage && (
          <div className={`absolute -right-2 bottom-1 text-2xl ${bodyColor} drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
            {PLAYER_EMOJI_BY_TIER[Math.min(weaponTier, PLAYER_EMOJI_BY_TIER.length - 1)]}
          </div>
        )}
        {isDead && (
          <div className="absolute inset-0 flex items-center justify-center text-4xl">💀</div>
        )}
        {onUpload && !heroImage && (
          <label
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-700/90 border border-slate-500/60
              flex items-center justify-center cursor-pointer hover:bg-slate-600/90 transition-colors text-xs"
            title="Upload hero image"
          >
            📷
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => e.target.files?.[0] && onUpload(e.target.files[0])}
            />
          </label>
        )}
      </div>
      <div
        className="w-14 h-1.5 rounded-full opacity-40"
        style={{ background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.6) 0%, transparent 70%)' }}
      />
    </div>
  );
}

const CATEGORY_GLOW: Record<EnemyCategory, string> = {
  beast:    'drop-shadow-[0_0_12px_rgba(34,197,94,0.5)]',
  humanoid: 'drop-shadow-[0_0_12px_rgba(239,68,68,0.5)]',
  undead:   'drop-shadow-[0_0_12px_rgba(139,92,246,0.5)]',
  demon:    'drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]',
};

export function EnemySprite({ emoji, category, phase, isDead = false }: EnemySpriteProps) {
  const spriteClass = getSpriteClass(phase, isDead);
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
        style={{ background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.5) 0%, transparent 70%)' }}
      />
    </div>
  );
}
