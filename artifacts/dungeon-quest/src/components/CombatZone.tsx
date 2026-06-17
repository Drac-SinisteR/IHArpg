import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES } from '@/game/data';
import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { PlayerSprite, EnemySprite } from './CharacterSprite';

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

interface CombatZoneProps {
  autoAttack: boolean;
  setAutoAttack: React.Dispatch<React.SetStateAction<boolean>>;
}

export function CombatZone({ autoAttack, setAutoAttack }: CombatZoneProps) {
  const { state, handleAttack, handlePotion, locked, setHeroImage } = useGame();
  const { player, enemy, zone, phase } = state;

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zoneBg     = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';

  const autoRef = useRef(autoAttack);
  autoRef.current = autoAttack;

  useEffect(() => {
    if (!autoAttack || locked || playerDead) return;
    const timer = setTimeout(() => { if (autoRef.current) handleAttack(); }, 500);
    return () => clearTimeout(timer);
  }, [autoAttack, locked, playerDead, handleAttack]);

  useEffect(() => { if (playerDead) setAutoAttack(false); }, [playerDead]);

  const [chargeKey, setChargeKey] = useState(0);
  const prevLockedRef = useRef(locked);
  useEffect(() => {
    if (prevLockedRef.current && !locked && !playerDead) setChargeKey(k => k + 1);
    prevLockedRef.current = locked;
  }, [locked, playerDead]);

  async function handleImageUpload(file: File) {
    setHeroImage(await resizeImage(file));
  }

  return (
    <div className={`flex-1 flex flex-col overflow-hidden min-h-0 relative ${zoneBg}`}>

      {/* Level-up banner */}
      {state.justLeveledUp && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-6 py-2 bg-yellow-400/20 border border-yellow-400/50 rounded-full level-up-glow pointer-events-none">
          <span className="text-yellow-300 font-bold text-sm tracking-wide">⬆ Level {state.newLevel}! ⬆</span>
        </div>
      )}

      {/* ── Player panel (left half) ─────────────────────────────────── */}
      <div className="flex-1 flex border-b border-white/10 overflow-hidden">

        {/* Image */}
        <div className="w-52 sm:w-72 flex-shrink-0 relative flex items-center justify-center bg-black/10 self-stretch overflow-hidden">
          {player.heroImage && (
            <img
              src={player.heroImage}
              alt="Hero"
              className="absolute inset-0 w-full h-full object-cover select-none"
            />
          )}
          <FloatingNumbers isPlayer={true} />
          <PlayerSprite
            weaponTier={player.equipment.weaponTier}
            isDead={playerDead}
            heroImage={player.heroImage}
            onUpload={handleImageUpload}
          />
        </div>

        {/* Data */}
        <div className="flex-1 flex flex-col justify-center gap-3 px-5 py-4 bg-black/25 backdrop-blur-sm">

          {/* Name + level + image upload */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-foreground text-base leading-tight">{player.name}</span>
            <span className="text-xs px-1.5 py-0.5 bg-primary/20 text-primary rounded border border-primary/30">
              Lv.{player.level}
            </span>
            <label className="ml-auto cursor-pointer flex items-center gap-1 text-xs px-2 py-0.5 rounded border border-slate-600/60 bg-slate-800/60 text-slate-300 hover:bg-slate-700/60 hover:text-slate-100 transition-colors flex-shrink-0">
              {player.heroImage ? '🖼 Change Image' : '📷 Set Image'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
              />
            </label>
          </div>

          {/* HP */}
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums">{player.hp}/{player.maxHp}</span>
            </div>
            <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
          </div>

          {/* Stats */}
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>⚔ ATK <span className="text-amber-400 font-bold">{player.baseAttack + (state.player.equipment.weaponTier > 0 ? state.player.equipment.weaponTier * 2 : 0)}</span></span>
            <span>🛡 DEF <span className="text-blue-400 font-bold">{player.baseDefense + Math.floor(player.equipment.armorTier * 1.5)}</span></span>
            <span>🧪 <span className="text-emerald-400 font-bold">{player.potions}</span></span>
          </div>

          {/* Attack charge bar */}
          {!playerDead && (
            <div>
              <div className="flex justify-between text-[10px] text-muted-foreground/50 mb-0.5">
                <span>⚡ ATK</span>
                <span>{locked ? 'charging…' : 'READY'}</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800/80 rounded-full overflow-hidden border border-slate-700/50">
                <div
                  key={chargeKey}
                  className={`h-full rounded-full attack-charge-bar ${locked ? 'bg-amber-500/70' : 'bg-amber-400'}`}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          {!playerDead && (
            <div className="flex flex-col gap-2">
              <button
                onClick={handleAttack}
                disabled={locked || autoAttack}
                className="w-full py-2.5 px-4 rounded-lg font-bold text-sm uppercase tracking-widest
                  bg-primary text-primary-foreground border border-primary/50
                  hover:brightness-110 active:scale-95
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all duration-150 shadow-lg shadow-primary/20"
              >
                {locked ? '⚡ …' : '⚔ Attack'}
              </button>
              <div className="flex gap-2">
                <button
                  onClick={handlePotion}
                  disabled={player.potions <= 0 || player.hp >= player.maxHp || locked}
                  className="flex-1 py-1.5 px-2 rounded-lg font-bold text-xs uppercase tracking-widest
                    bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
                    hover:brightness-110 active:scale-95
                    disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
                >
                  🧪 Potion ({player.potions})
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
                  {autoAttack ? '⚡ Auto ON' : '💤 Auto'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Enemy panel (right half) ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Data */}
        <div className="flex-1 flex flex-col justify-center gap-3 px-5 py-4 bg-black/25 backdrop-blur-sm">

          {/* Name + level */}
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground text-base leading-tight">{enemy.name}</span>
            <span className="text-xs px-1.5 py-0.5 bg-red-900/40 text-red-300 rounded border border-red-700/40">
              Lv.{enemy.level}
            </span>
          </div>

          {/* HP */}
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums">{enemy.hp}/{enemy.maxHp}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>

          {/* Stats */}
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>⚔ ATK <span className="text-red-400 font-bold">{enemy.attack}</span></span>
            <span>🛡 DEF <span className="text-slate-400 font-bold">{enemy.defense}</span></span>
          </div>

          {/* Category */}
          <div>
            <span className="text-xs px-2 py-0.5 bg-slate-800/60 text-slate-400 rounded border border-slate-600/40 capitalize">
              {enemy.category}
            </span>
          </div>
        </div>

        {/* Image */}
        <div className="w-32 sm:w-44 flex-shrink-0 relative flex items-center justify-center bg-black/10">
          <FloatingNumbers isPlayer={false} />
          <EnemySprite
            emoji={enemy.emoji}
            category={enemy.category}
            phase={phase}
            isDead={enemyDead}
          />
        </div>
      </div>

    </div>
  );
}
