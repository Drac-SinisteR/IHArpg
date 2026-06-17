import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES } from '@/game/data';
import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { PlayerSprite } from './CharacterSprite';
import { EnemySprite } from './CharacterSprite';
import { CombatLog } from './CombatLog';

const ZONE_BG_CLASSES = [
  'zone-forest','zone-cave','zone-castle','zone-demon',
  'zone-tundra','zone-volcanic','zone-sunken','zone-swamp',
  'zone-shadow','zone-crystal','zone-sky','zone-crypt',
  'zone-dragon','zone-abyss','zone-plague','zone-temple',
  'zone-void','zone-celestial','zone-chaos','zone-infernal',
];

async function resizeImage(file: File, maxPx = 200): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(maxPx / img.width, maxPx / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.src = URL.createObjectURL(file);
  });
}

export function CombatZone() {
  const { state, handleAttack, handlePotion, locked, setHeroImage } = useGame();
  const { player, enemy, zone, phase } = state;

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zoneBg     = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';
  const zoneData   = ZONES[zone.zoneId] ?? ZONES[0];

  const [autoAttack, setAutoAttack] = useState(false);
  const autoRef = useRef(autoAttack);
  autoRef.current = autoAttack;

  useEffect(() => {
    if (!autoAttack || locked || playerDead) return;
    const timer = setTimeout(() => { if (autoRef.current) handleAttack(); }, 500);
    return () => clearTimeout(timer);
  }, [autoAttack, locked, playerDead, handleAttack]);

  useEffect(() => { if (playerDead) setAutoAttack(false); }, [playerDead]);

  async function handleImageUpload(file: File) {
    const dataUrl = await resizeImage(file);
    setHeroImage(dataUrl);
  }

  return (
    <div className={`flex-1 relative flex flex-col items-stretch ${zoneBg} overflow-hidden`}>
      {/* Zone name overlay */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10">
        <span className="text-xs text-muted-foreground/60 uppercase tracking-widest">
          {zoneData.name}
        </span>
      </div>

      {/* Level up banner */}
      {state.justLeveledUp && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 px-6 py-2 bg-yellow-400/20 border border-yellow-400/50 rounded-full level-up-glow">
          <span className="text-yellow-300 font-bold text-sm tracking-wide">
            ⬆ Level {state.newLevel}! ⬆
          </span>
        </div>
      )}

      {/* Main combat layout */}
      <div className="flex-1 flex items-center px-4 gap-3 py-4 min-h-0">

        {/* ── Player column ─────────────────────────────────── */}
        <div className="flex flex-col items-center gap-2 w-48 flex-shrink-0">
          <div className="text-sm font-bold text-foreground">{player.name}</div>

          <div className="relative">
            <FloatingNumbers isPlayer={true} />
            <PlayerSprite
              weaponTier={player.equipment.weaponTier}
              isDead={playerDead}
              heroImage={player.heroImage}
              onUpload={handleImageUpload}
            />
          </div>

          {/* HP bar */}
          <div className="w-full">
            <div className="text-xs text-center text-muted-foreground mb-1">
              ❤️ {player.hp}/{player.maxHp}
            </div>
            <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
          </div>

          {/* Action bar */}
          {!playerDead && (
            <div className="w-full flex flex-col gap-1.5">
              <button
                onClick={handleAttack}
                disabled={locked || playerDead || autoAttack}
                className="w-full py-2 px-4 rounded-lg font-bold text-sm uppercase tracking-widest
                  bg-primary text-primary-foreground border border-primary/50
                  hover:brightness-110 active:scale-95
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all duration-150 shadow-lg shadow-primary/20"
              >
                {locked ? '⚡ ...' : '⚔ Attack'}
              </button>
              <div className="flex gap-1.5">
                <button
                  onClick={handlePotion}
                  disabled={player.potions <= 0 || player.hp >= player.maxHp || locked}
                  className="flex-1 py-1.5 px-2 rounded-lg font-bold text-xs uppercase tracking-widest
                    bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
                    hover:brightness-110 active:scale-95
                    disabled:opacity-30 disabled:cursor-not-allowed
                    transition-all duration-150"
                >
                  🧪 ({player.potions})
                </button>
                <button
                  onClick={() => setAutoAttack(a => !a)}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-xs uppercase tracking-widest
                    border transition-all duration-150 active:scale-95
                    ${autoAttack
                      ? 'bg-amber-600/80 text-amber-100 border-amber-500/70 shadow-md shadow-amber-500/20'
                      : 'bg-slate-700/60 text-slate-300 border-slate-600/50 hover:brightness-110'
                    }`}
                >
                  {autoAttack ? '⚡ ON' : '💤 Auto'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Combat log (center) ───────────────────────────── */}
        <div className="flex-1 flex flex-col min-h-0">
          <div
            className="bg-card/60 backdrop-blur-sm rounded-lg border border-border p-3 overflow-y-auto h-full"
            style={{ minHeight: '120px', maxHeight: '220px' }}
          >
            <CombatLog />
          </div>
        </div>

        {/* ── Enemy column ──────────────────────────────────── */}
        <div className="flex flex-col items-center gap-2 w-48 flex-shrink-0">
          <div className="text-sm font-bold text-foreground">{enemy.name}</div>

          <div className="relative">
            <FloatingNumbers isPlayer={false} />
            <EnemySprite
              emoji={enemy.emoji}
              category={enemy.category}
              phase={phase}
              isDead={enemyDead}
            />
          </div>

          <div className="w-full">
            <div className="text-xs text-center text-muted-foreground mb-1">
              ❤️ {enemy.hp}/{enemy.maxHp}
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>

          <div className="text-xs text-muted-foreground text-center capitalize text-slate-500">
            {enemy.category}
          </div>
        </div>

      </div>
    </div>
  );
}
