import { useState } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, POTION_COST, POTION_RESTORE, ZONES, spawnEnemy, spawnEnemyByName, ALL_ENEMY_TEMPLATES, RARITY_TIERS } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier } from '@/game/types';
import { CombatLog } from './CombatLog';

const TABS = ['🗺 Zones', '🏪 Shop', '📖 Bestiary', '☠ Kill Log', '📘 Guide', '📜 Log'] as const;
type Tab = typeof TABS[number];

/* ── chip ─────────────────────────────────────────────────────────── */
function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-all duration-100 active:scale-95 whitespace-nowrap flex-shrink-0
        ${active
          ? 'bg-cyan-700/60 text-cyan-100 border-cyan-500/70'
          : 'bg-slate-800/60 text-slate-200 border-slate-500/50 hover:text-white hover:bg-slate-700/50'
        }`}
    >
      {children}
    </button>
  );
}

/* ── shop item ────────────────────────────────────────────────────── */
function ShopItem({ emoji, name, sub, cost, canAfford, maxed, onClick }: {
  emoji: string; name: string; sub: string; cost: number; canAfford: boolean; maxed: boolean; onClick: () => void;
}) {
  if (maxed) return (
    <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-slate-800/20 border border-slate-700/20 opacity-40">
      <span className="text-2xl">{emoji}</span>
      <span className="text-[10px] text-slate-300">MAX</span>
    </div>
  );
  return (
    <button
      onClick={onClick}
      disabled={!canAfford}
      className="flex flex-col items-center gap-1 p-2 rounded-lg border bg-slate-800/50 border-slate-600/40
        hover:bg-slate-700/60 hover:border-slate-500/50 disabled:opacity-30 disabled:cursor-not-allowed
        transition-all duration-100 active:scale-95"
    >
      <span className="text-2xl">{emoji}</span>
      <span className="text-[10px] font-semibold text-slate-200 leading-tight text-center">{name}</span>
      <span className="text-[10px] text-slate-300">{sub}</span>
      <span className={`text-[10px] font-bold ${canAfford ? 'text-amber-400' : 'text-slate-400'}`}>{cost}💰</span>
    </button>
  );
}

/* ── tabs ─────────────────────────────────────────────────────────── */
export function BottomPanel() {
  const { state, dispatch } = useGame();
  const { player, zone, maxZoneReached, defeatedEnemyNames, targetEnemyName } = state;
  const [activeTab, setActiveTab] = useState<Tab>('🗺 Zones');

  const weapon      = WEAPONS[player.equipment.weaponTier];
  const armor       = ARMORS[player.equipment.armorTier];
  const accessory   = ACCESSORIES[player.equipment.accessoryTier];
  const nextWeapon    = WEAPONS[player.equipment.weaponTier + 1];
  const nextArmor     = ARMORS[player.equipment.armorTier + 1];
  const nextAccessory = ACCESSORIES[player.equipment.accessoryTier + 1];

  const unlockedZones = ZONES.filter(z => z.id <= maxZoneReached);
  const defeatedTemplates = defeatedEnemyNames
    .map(n => ALL_ENEMY_TEMPLATES.find(t => t.name === n))
    .filter((t): t is (typeof ALL_ENEMY_TEMPLATES)[number] => !!t && !t.isBoss);

  function travelTo(zoneId: number) {
    const enemy = targetEnemyName ? spawnEnemyByName(targetEnemyName, state.enemyKillCounts, zoneId) : spawnEnemy(zoneId, 0, state.enemyKillCounts);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }
  function toggleTarget(name: string) {
    dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: targetEnemyName === name ? null : name } });
  }

  return (
    <div className="bottom-panel-outer border-t border-border bg-card/95 backdrop-blur-sm flex-shrink-0 flex flex-col md:h-[196px]">

      {/* Tab bar */}
      <div className="bottom-panel-tabs flex border-b border-border flex-shrink-0">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 text-xs font-semibold transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'text-white border-primary'
                : 'text-slate-300 border-transparent hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bottom-panel-content flex-1 overflow-y-auto px-4 py-2.5">

        {/* ── Zones & Enemies ─────────────────────────────── */}
        {activeTab === '🗺 Zones' && (
          <div className="flex gap-3 h-full">

            {/* Zone cards */}
            <div className="flex-1 flex flex-col gap-1.5 min-w-0">
              <div className="text-xs uppercase tracking-widest text-slate-300 font-semibold">Travel</div>
              {unlockedZones.length > 1 ? (
                <div className="flex flex-wrap gap-1.5 overflow-y-auto scrollbar-none content-start">
                  {unlockedZones.map(z => (
                    <button
                      key={z.id}
                      onClick={() => travelTo(z.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-all whitespace-nowrap active:scale-95 ${
                        zone.zoneId === z.id
                          ? 'bg-cyan-800/60 border-cyan-500/70 text-cyan-100 shadow-[0_0_8px_rgba(6,182,212,0.25)]'
                          : 'bg-slate-800/50 border-slate-600/30 text-slate-300 hover:bg-slate-700/60 hover:border-slate-500/50'
                      }`}
                    >
                      <span className="text-sm">🗺</span>
                      <span className="text-sm font-semibold">{z.name}</span>
                      {zone.zoneId === z.id && <span className="text-xs text-cyan-400/70 ml-0.5">▶</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic">Clear enemies to unlock zones</p>
              )}
            </div>

            {/* Divider */}
            <div className="w-px bg-white/10 flex-shrink-0" />

            {/* Enemy targeting */}
            <div className="flex-1 flex flex-col gap-1.5 min-w-0">
              <div className="text-xs uppercase tracking-widest text-slate-300 font-semibold">Hunt</div>
              <div className="flex flex-col gap-1 overflow-y-auto scrollbar-none">
                <button
                  onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: null } })}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-sm font-semibold transition-all active:scale-95 ${
                    !targetEnemyName
                      ? 'bg-slate-600/60 border-slate-400/50 text-white'
                      : 'bg-slate-800/40 border-slate-500/40 text-slate-200 hover:bg-slate-700/40'
                  }`}
                >
                  ⚔ Any Enemy
                </button>
                {defeatedTemplates.map(t => (
                  <button
                    key={t.name}
                    onClick={() => toggleTarget(t.name)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-sm font-semibold transition-all active:scale-95 ${
                      targetEnemyName === t.name
                        ? 'bg-red-900/60 border-red-500/60 text-red-100 shadow-[0_0_8px_rgba(239,68,68,0.2)]'
                        : 'bg-slate-800/40 border-slate-600/30 text-slate-300 hover:bg-slate-700/50'
                    }`}
                  >
                    <span>{t.emoji}</span>
                    <span className="truncate">{t.name}</span>
                    {(state.enemyKillCounts?.[t.name] ?? 0) > 0 && (
                      <span className="ml-auto text-xs text-slate-400 font-normal tabular-nums">×{state.enemyKillCounts?.[t.name] ?? 0}</span>
                    )}
                  </button>
                ))}
                {defeatedTemplates.length === 0 && (
                  <p className="text-sm text-slate-400 italic leading-tight">Defeat enemies to unlock targeting</p>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="w-px bg-white/10 flex-shrink-0" />

            {/* Kill stats */}
            <div className="flex-1 flex flex-col gap-1.5 min-w-0">
              <div className="text-xs uppercase tracking-widest text-slate-300 font-semibold">Kill Stats</div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                  <span className="text-lg">💀</span>
                  <div>
                    <div className="text-xs text-slate-400">Total Kills</div>
                    <div className="text-base font-bold text-amber-400 tabular-nums">{player.totalKills}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                  <span className="text-lg">📍</span>
                  <div>
                    <div className="text-xs text-slate-400">Zone Kills</div>
                    <div className="text-base font-bold text-cyan-400 tabular-nums">{zone.killsInZone}</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ── Shop ────────────────────────────────────────── */}
        {activeTab === '🏪 Shop' && (
          <div className="flex items-start gap-3">
            <div className="grid grid-cols-4 gap-2 flex-1">
              <ShopItem
                emoji={nextWeapon?.emoji ?? weapon.emoji}
                name={nextWeapon?.name ?? weapon.name}
                sub={nextWeapon ? `+${nextWeapon.attackBonus} ATK` : `+${weapon.attackBonus} ATK`}
                cost={nextWeapon?.cost ?? 0}
                canAfford={!!nextWeapon && player.gold >= nextWeapon.cost}
                maxed={!nextWeapon}
                onClick={() => nextWeapon && dispatch({ type: 'BUY_WEAPON', payload: { tier: (player.equipment.weaponTier + 1) as WeaponTier, cost: nextWeapon.cost } })}
              />
              <ShopItem
                emoji={nextArmor?.emoji ?? armor.emoji}
                name={nextArmor?.name ?? armor.name}
                sub={nextArmor ? `+${nextArmor.defenseBonus} DEF` : `+${armor.defenseBonus} DEF`}
                cost={nextArmor?.cost ?? 0}
                canAfford={!!nextArmor && player.gold >= nextArmor.cost}
                maxed={!nextArmor}
                onClick={() => nextArmor && dispatch({ type: 'BUY_ARMOR', payload: { tier: (player.equipment.armorTier + 1) as ArmorTier, cost: nextArmor.cost } })}
              />
              <ShopItem
                emoji={nextAccessory?.emoji ?? accessory.emoji}
                name={nextAccessory?.name ?? accessory.name}
                sub={nextAccessory ? `+${nextAccessory.hpBonus} MaxHP` : `+${accessory.hpBonus} MaxHP`}
                cost={nextAccessory?.cost ?? 0}
                canAfford={!!nextAccessory && player.gold >= nextAccessory.cost}
                maxed={!nextAccessory}
                onClick={() => nextAccessory && dispatch({ type: 'BUY_ACCESSORY', payload: { tier: (player.equipment.accessoryTier + 1) as AccessoryTier, cost: nextAccessory.cost } })}
              />
              <ShopItem
                emoji="🧪"
                name="Potion"
                sub={`+${POTION_RESTORE} HP`}
                cost={POTION_COST}
                canAfford={player.gold >= POTION_COST}
                maxed={false}
                onClick={() => dispatch({ type: 'BUY_POTION', payload: { cost: POTION_COST } })}
              />
            </div>
            <div className="text-xs text-slate-200 flex flex-col gap-1 pt-2 flex-shrink-0">
              <span>💰 Gold: <span className="text-amber-400 font-bold">{player.gold}</span></span>
            </div>
          </div>
        )}

        {/* ── Bestiary ────────────────────────────────────── */}
        {activeTab === '📖 Bestiary' && (() => {
          const enemyKillCounts = state.enemyKillCounts ?? {};
          const rarityKillCounts = state.rarityKillCounts ?? {};
          const encountered = ALL_ENEMY_TEMPLATES.filter(t => (enemyKillCounts[t.name] ?? 0) > 0)
            .sort((a, b) => (enemyKillCounts[b.name] ?? 0) - (enemyKillCounts[a.name] ?? 0));
          if (encountered.length === 0) {
            return <p className="text-sm text-slate-400 italic">Defeat enemies to fill the Bestiary.</p>;
          }
          return (
            <div className="flex flex-col gap-2 overflow-y-auto scrollbar-none">
              {encountered.map(t => {
                const total = enemyKillCounts[t.name] ?? 0;
                const rarityByTier = rarityKillCounts[t.name] ?? {};
                const rarityTotal = Object.values(rarityByTier).reduce((s, n) => s + n, 0);
                const normalKills = total - rarityTotal;
                const killedTiers = (Object.entries(rarityByTier) as [string, number][])
                  .sort((a, b) => Number(a[0]) - Number(b[0]));
                return (
                  <div key={t.name} className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                    <span className="text-xl flex-shrink-0 mt-0.5">{t.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-100">{t.name}</span>
                        <span className="text-xs text-slate-400">{t.category}</span>
                        {(() => {
                          const bonus = Math.floor(total / 500);
                          const nextAt = (bonus + 1) * 500;
                          return bonus > 0 ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-green-900/50 text-green-300 border-green-600/60 font-bold tabular-nums">
                              +{bonus} lvl · next at {nextAt}
                            </span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-slate-800/60 text-slate-500 border-slate-600/40 tabular-nums">
                              {total}/500 to +1 lvl
                            </span>
                          );
                        })()}
                        <span className="ml-auto text-xs font-bold text-amber-400 tabular-nums flex-shrink-0">💀 ×{total}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {normalKills > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 border border-slate-500/40 text-slate-300 tabular-nums">
                            Normal ×{normalKills}
                          </span>
                        )}
                        {killedTiers.map(([tierIdx, count]) => {
                          const tier = RARITY_TIERS[Number(tierIdx)];
                          if (!tier) return null;
                          return (
                            <span
                              key={tierIdx}
                              className={`text-[10px] px-1.5 py-0.5 rounded border tabular-nums font-semibold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                              style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
                            >
                              {tier.emoji} {tier.name} ×{count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── Kill Log ────────────────────────────────────── */}
        {activeTab === '☠ Kill Log' && (() => {
          const deathLog = state.deathLog ?? [];
          const enemyKillCounts = state.enemyKillCounts ?? {};
          if (deathLog.length === 0) {
            return <p className="text-sm text-slate-400 italic">You haven't died yet. Stay alive!</p>;
          }
          const last = deathLog[deathLog.length - 1];
          const deathCounts: Record<string, number> = {};
          const lastDamage: Record<string, number> = {};
          const lastZone: Record<string, string> = {};
          const lastRarityTier: Record<string, number | undefined> = {};
          for (const e of deathLog) {
            deathCounts[e.enemyName] = (deathCounts[e.enemyName] ?? 0) + 1;
            lastDamage[e.enemyName] = e.damage;
            lastZone[e.enemyName] = e.zoneName;
            lastRarityTier[e.enemyName] = e.rarityTier;
          }
          const sorted = Object.entries(deathCounts).sort((a, b) => b[1] - a[1]);
          const template = (name: string) => ALL_ENEMY_TEMPLATES.find(t => t.name === name);
          const rarityBadge = (tierIdx: number | undefined) => {
            if (tierIdx == null) return null;
            const tier = RARITY_TIERS[tierIdx];
            if (!tier) return null;
            return (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
              >
                {tier.emoji} {tier.name}
              </span>
            );
          };
          return (
            <div className="flex flex-col gap-3 overflow-y-auto scrollbar-none">
              {/* Last killed by */}
              <div className="px-3 py-2 rounded-lg bg-red-950/50 border border-red-700/50">
                <p className="text-[10px] uppercase tracking-widest text-red-400 font-bold mb-1">Last killed by</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl">{template(last.enemyName)?.emoji ?? '👹'}</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-red-200">{last.enemyName}</span>
                    {rarityBadge(last.rarityTier)}
                    <span className="text-xs text-red-400">— {last.damage} dmg</span>
                  </div>
                  <span className="ml-auto text-[10px] text-slate-500">{last.zoneName}</span>
                </div>
              </div>
              {/* Death leaderboard */}
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-1">Deaths by enemy ({deathLog.length} total)</p>
              {sorted.map(([name, count]) => {
                const t = template(name);
                const killBonus = Math.floor((enemyKillCounts[name] ?? 0) / 500);
                const tierIdx = lastRarityTier[name];
                return (
                  <div key={name} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                    <span className="text-lg flex-shrink-0">{t?.emoji ?? '👹'}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-slate-100">{name}</span>
                        {rarityBadge(tierIdx)}
                        {(() => {
                          const kills = enemyKillCounts[name] ?? 0;
                          const nextAt = (killBonus + 1) * 500;
                          return killBonus > 0 ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-green-900/50 text-green-300 border-green-600/60 font-bold tabular-nums">
                              +{killBonus} lvl · {kills} kills · next at {nextAt}
                            </span>
                          ) : kills > 0 ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-slate-800/60 text-slate-400 border-slate-600/40 tabular-nums">
                              {kills}/500 kills to +1 lvl
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-slate-400">Last dmg: <span className="text-red-300 font-semibold tabular-nums">{lastDamage[name]}</span></span>
                        <span className="text-xs text-slate-400">{lastZone[name]}</span>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-red-400 tabular-nums flex-shrink-0">☠ ×{count}</span>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── Guide ───────────────────────────────────────── */}
        {activeTab === '📘 Guide' && (() => {
          const G = ({ children }: { children: React.ReactNode }) => (
            <span className="inline-block text-[10px] px-1.5 py-0.5 rounded border bg-slate-700/60 text-slate-300 border-slate-500/50 font-semibold">{children}</span>
          );
          const H = ({ children }: { children: React.ReactNode }) => (
            <p className="text-[10px] uppercase tracking-widest font-extrabold text-slate-500 mt-3 mb-1 first:mt-0">{children}</p>
          );
          const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
            <div className="flex gap-2 items-start text-xs leading-relaxed">
              <span className="text-slate-500 flex-shrink-0 w-24">{label}</span>
              <span className="text-slate-300">{children}</span>
            </div>
          );
          return (
            <div className="flex flex-col gap-0.5 overflow-y-auto scrollbar-none pb-2 text-xs">

              <H>🎮 Core Loop</H>
              <Row label="Goal">Kill enemies to earn XP &amp; gold → level up → buy gear → push deeper zones.</Row>
              <Row label="Turn order">You attack → enemy attacks. Each click = one exchange. Use <G>AUTO</G> to repeat automatically.</Row>
              <Row label="Death">You respawn at Dark Woods with full HP. Gold &amp; XP are kept. A death is logged in ☠ Kill Log.</Row>

              <H>⚔ Combat buttons</H>
              <Row label="ATK">Deal damage based on your Attack vs enemy Defense. Can crit for bonus XP &amp; gold.</Row>
              <Row label="🧪 Potions">Restores 40 HP. Buy more in the Shop for 30 gold each. Greyed out at full HP.</Row>
              <Row label="AUTO">Toggles auto-attack — fires every combat tick hands-free. Toggle off to regain manual control.</Row>

              <H>⚡ Charge / ATK Surge</H>
              <Row label="What it does">Grants +50 flat ATK for 60 seconds. Timer shown in the header as <G>ATK SURGE +50 (60s)</G>.</Row>
              <Row label="When ready">Available at game start and resets on every respawn. Use it on tough rare enemies or bosses.</Row>

              <H>📊 Stats &amp; Leveling</H>
              <Row label="Crit Chance">Starts 5% → gains +0.2% per level (cap 60%). A crit hit awards bonus XP &amp; gold.</Row>
              <Row label="Crit Damage">Starts 1.5× → gains +0.005× per level (cap 3.0×).</Row>
              <Row label="Dodge">Starts 3% → gains +0.1% per level (cap 40%). A dodge nullifies the enemy hit entirely.</Row>
              <Row label="Agility">Starts 3 → +1 every 8 levels. Reduces incoming damage.</Row>

              <H>🌟 Rarity System</H>
              <Row label="Spawn chance">1% of enemies spawn as a rare variant — Uncommon up to Apocalyptic (19 tiers).</Row>
              <Row label="Scaling">Rarer tiers have massive HP/ATK/DEF multipliers but give proportionally higher XP &amp; gold rewards.</Row>
              <Row label="Bestiary">The 📖 Bestiary shows how many of each rarity tier you've killed per enemy type.</Row>
              <Row label="Kill Log">The ☠ Kill Log shows the rarity tier of the enemy that last killed you (your nemesis).</Row>

              <H>🏹 Hunt targeting</H>
              <Row label="How">In the 🗺 Zones tab, click an enemy name to pin it as your Hunt target. A gold border marks it.</Row>
              <Row label="Effect">Only that enemy spawns until you deselect. Great for grinding a specific type for kill bonuses.</Row>

              <H>☠ Kill Bonuses</H>
              <Row label="Formula">Every 500 kills of the same enemy → that enemy gains +1 level bonus permanently.</Row>
              <Row label="What scales">HP, ATK, DEF, XP reward, and gold reward all increase with each bonus level.</Row>
              <Row label="In combat">A green <G>+N lvl</G> badge appears next to the enemy name and green deltas show next to ATK &amp; DEF.</Row>
              <Row label="Progress">Under 500 kills a grey <G>X/500</G> chip tracks your progress toward the first bonus.</Row>

              <H>🗺 Zones</H>
              <Row label="Unlock">Clear the kill quota for the current zone to unlock the next one. Quota shown in zone header.</Row>
              <Row label="Travel">Click a zone name in the 🗺 Zones tab to travel there instantly.</Row>
              <Row label="All zones">Dark Woods (1k) → Dark Cave (2k) → Haunted Castle (3k) → Demon Realm (4k) → … → Infernal Core (∞).</Row>

              <H>💀 Dark Woods Bosses</H>
              <Row label="Mid-bosses">Two mid-bosses have a 0.5% spawn chance each (after being unlocked). Massive HP and ATK.</Row>
              <Row label="Final boss">Unlocks at kill 999 once both mid-bosses are slain. 500× base HP — the ultimate challenge.</Row>
              <Row label="Boss badge">A pulsing red <G>BOSS</G> badge replaces the rarity chip. Bosses never get rarity variants.</Row>

              <H>🏪 Shop</H>
              <Row label="Weapon">101 upgrade tiers. Each tier boosts flat ATK. Buy with gold earned from kills.</Row>
              <Row label="Armor">101 upgrade tiers. Each tier reduces incoming damage (flat DEF bonus).</Row>
              <Row label="Accessory">101 upgrade tiers. Provides bonus HP and combined stat boosts.</Row>
              <Row label="Potions">30 gold each, restore 40 HP. Stock up before taking on bosses or deep zones.</Row>

              <H>📖 Bestiary</H>
              <Row label="Unlock">Entries appear after you kill an enemy type for the first time.</Row>
              <Row label="Kill tiers">Shows Normal kills + each rarity tier count in colour-coded chips.</Row>
              <Row label="Level badge">Green <G>+N lvl</G> badge shows current kill bonus; grey chip shows progress to next bonus.</Row>

              <H>📜 Changelog</H>
              <div className="flex flex-col gap-0.5 pl-1 border-l-2 border-slate-700 mt-1">
                {[
                  ['Zone system', '20 zones with escalating kill quotas and difficulty ratings.'],
                  ['Dark Woods boss tier', '18-enemy pool with 0.5% mid-boss spawns and a kill-999 final boss.'],
                  ['Kill scaling', 'Every 500 kills of one enemy permanently boosts that enemy\'s level (+HP/ATK/DEF/XP/gold).'],
                  ['Kill Log tab (☠)', 'Tracks every death — enemy, damage, zone, and rarity of the killer.'],
                  ['Bestiary rarity kills', 'Per-enemy rarity breakdown chips with kill counts per tier.'],
                  ['Combat zone badges', 'Live green +N lvl badge and stat deltas (ATK/DEF/HP) shown during combat.'],
                  ['Nemesis rarity badge', 'Kill Log shows the rarity tier of the enemy that last killed you.'],
                  ['Guide tab', 'This tab — full feature walkthrough and changelog.'],
                ].map(([title, desc]) => (
                  <div key={title} className="py-0.5">
                    <span className="text-slate-200 font-semibold">{title}: </span>
                    <span className="text-slate-400">{desc}</span>
                  </div>
                ))}
              </div>

            </div>
          );
        })()}

        {/* ── Combat Log ──────────────────────────────────── */}
        {activeTab === '📜 Log' && <CombatLog />}

      </div>
    </div>
  );
}
