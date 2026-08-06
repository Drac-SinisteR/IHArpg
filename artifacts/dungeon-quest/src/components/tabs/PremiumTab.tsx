import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, ZONES, spawnEnemy, spawnEnemyByName, spawnPitEnemy, ALL_ENEMY_TEMPLATES, RARITY_TIERS, getPotionTier, POTION_TIERS, getPotionCount, ZONE_ENEMIES, zoneBaseLevel, BEYOND_ARENA_ID, VOID_ZONE_ID, TRAINING_DUMMY_ZONE_ID, getZoneName, PORTAL_COSTS, GATHER_NODE_INFO, FIELD_NODE_DROPS, FIELD_DROP_RATES, ZONE_TOWER_UPGRADES, FIELD_DROP_BY_KEY, MEADOW_POTION_RECIPES, FIELD_DROP_RARITY_COLORS } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier, CraftedGearSlot, CraftSkill, CraftingSkills } from '@/game/types';
import { WEAPON_TYPES, ARMOR_TYPES, RING_TYPES, NECKLACE_TYPES, TALISMAN_TYPES, getGearDef, MATERIAL_BY_ID, XP_POTION_DEFS, GATHER_POTION_DEFS, COMBAT_RAGE_POTION_DEFS, COMBAT_RAGE_POTION_BY_KEY, COMBAT_BLITZ_POTION_DEFS, COMBAT_BLITZ_POTION_BY_KEY, GATHER_RAGE_POTION_DEFS, GATHER_RAGE_POTION_BY_KEY, GATHER_BLITZ_POTION_DEFS, GATHER_BLITZ_POTION_BY_KEY, tierZone, craftFailChance, craftUpgradeChance } from '@/game/craftingData';
import { GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR } from '@/game/gatheringGearData';
import { isMeadowWindowActive, getMeadowWindowInfo } from '@/lib/meadowWindowUtils';
import { fmtN } from '@/lib/utils';
import { TITLES, TIER_COLORS, TIER_LABEL, checkTitleRequirement, getTotalTitleBonuses, getBondHours, TITLE_FONTS, TITLE_FONT_SIZES } from '@/game/titles';
import type { TitleTier } from '@/game/titles';
import { G, ENEMY_ZONE_MAP, Chip, nodeAttunementBonus, nodeRarityBonusFn, nodeFortBonusFn, towerTotalBonus, BASE, BASE_RES_TO_MEADOW, getMatHave, ShopItem, BoardCard, timeAgo, GATHER_LABEL, fmtGather, fmtPotionCountdown, PURCHASE_ACTIONS, fmtStatValue, STAT_LABEL, TIER_LABEL_ROM, MAT_RARITY_COL, resolveMatInfo, MatIngredientRow, PotIngChip } from './tabUtils';

const GEM_BONUSES: { key: string; emoji: string; label: string; desc: string }[] = [
  { key: 'atk',         emoji: '⚔️',  label: 'Attack',        desc: '+1% base ATK per 10 gems' },
  { key: 'def',         emoji: '🛡️',  label: 'Defense',       desc: '+1% base DEF per 10 gems' },
  { key: 'hp',          emoji: '❤️',  label: 'Max HP',         desc: '+1% max HP per 10 gems'  },
  { key: 'gold',        emoji: '💰',  label: 'Gold Gain',      desc: '+1% gold drops per 10 gems' },
  { key: 'xp',          emoji: '✨',  label: 'XP Gain',        desc: '+1% XP gain per 10 gems' },
  { key: 'forest',      emoji: '🌲',  label: 'Forest Yield',   desc: '+1% forest gather per 10 gems' },
  { key: 'mountain',    emoji: '⛰️',  label: 'Mountain Yield', desc: '+1% mountain gather per 10 gems' },
  { key: 'quarry',      emoji: '🪨',  label: 'Quarry Yield',   desc: '+1% quarry gather per 10 gems' },
  { key: 'fishing',     emoji: '🎣',  label: 'Fishing Yield',  desc: '+1% fishing gather per 10 gems' },
  { key: 'double_hit',  emoji: '⚔️⚔️', label: 'Double Hit',     desc: '+1% chance to strike twice per 10 gems' },
  { key: 'crit_dmg',   emoji: '💥',   label: 'Crit Damage',    desc: '+1% crit multiplier per 10 gems' },
  { key: 'drop_chance', emoji: '🎁',  label: 'Drop Chance',    desc: '+1% item drop chance per 10 gems' },
  { key: 'agility',     emoji: '⚡',  label: 'Agility',        desc: '+1% agility per 10 gems' },
  { key: 'crafting_xp',  emoji: '⚒️',  label: 'Crafting XP',   desc: '+1% crafting XP per 10 gems' },
  { key: 'gathering_xp', emoji: '🌿',  label: 'Gathering XP',  desc: '+1% gathering XP per 10 gems' },
  { key: 'overflow_xp',  emoji: '🌀',  label: 'Overflow XP',   desc: '+1% overflow XP per 10 gems' },
];

const MAX_GEMS_PER_BONUS = 2000;

export function PremiumTab() {
  const { state, dispatch, saveGame } = useGame();
  const gems = state.gems ?? 0;
  const boundGems = state.boundGems ?? 0;
  const totalGems = gems + boundGems;
  const gemBonuses = state.gemBonuses ?? {};

  const [loading, setLoading]         = useState(false);
  const [spending, setSpending]       = useState<string | null>(null);
  const [spendAmt, setSpendAmt]       = useState<Record<string, number>>({});
  const [error, setError]             = useState<string | null>(null);
  const [verifying, setVerifying]     = useState(false);
  const [verifyMsg, setVerifyMsg]     = useState<string | null>(null);
  const [synced, setSynced]           = useState(false);

  // On first open, sync gem balance from server
  useEffect(() => {
    if (synced) return;
    setSynced(true);
    fetch(`${BASE}api/whop/gems`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.gems !== undefined) {
          dispatch({ type: 'SET_GEM_BONUSES', payload: { gems: data.gems, bonuses: data.bonuses ?? {} } });
        }
      })
      .catch(() => {});
  }, [synced, dispatch]);

  // Check for ?checkoutId= in URL on mount (Whop redirect-back)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutId = params.get('checkoutId');
    if (!checkoutId) return;
    setVerifying(true);
    // Remove from URL
    const url = new URL(window.location.href);
    url.searchParams.delete('checkoutId');
    window.history.replaceState({}, '', url.toString());

    fetch(`${BASE}api/whop/verify`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkoutId, playerName: state.player.name }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.ok) {
          dispatch({ type: 'SET_GEM_BONUSES', payload: { gems: data.gems, bonuses: data.bonuses ?? {} } });
          setTimeout(saveGame, 0);
          setVerifyMsg(`💎 ${data.gemsGranted ?? ''} Gems added to your account!`);
        } else {
          setVerifyMsg(data.error ?? 'Payment could not be verified.');
        }
      })
      .catch(() => setVerifyMsg('Payment verification failed.'))
      .finally(() => setVerifying(false));
  }, [dispatch]);

  async function handleBuy(planId: string) {
    setLoading(true);
    setError(null);
    try {
      const redirectUrl = window.location.href.split('?')[0] + '?checkoutId=CHECKOUT_ID';
      const r = await fetch(`${BASE}api/whop/checkout`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, redirectUrl }),
      });
      const data = await r.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setError(data.error ?? 'Could not start checkout.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSpend(bonusKey: string) {
    const amount = spendAmt[bonusKey] ?? 10;
    if (amount <= 0 || amount % 10 !== 0) { setError('Amount must be a multiple of 10.'); return; }
    if (amount > totalGems) { setError('Not enough gems.'); return; }
    const current = gemBonuses[bonusKey] ?? 0;
    if (current + amount > MAX_GEMS_PER_BONUS) { setError(`Max bonus reached (200%) for this stat.`); return; }
    // Use bound gems first, then premium gems
    const boundToUse = Math.min(amount, boundGems);
    const premiumToUse = amount - boundToUse;
    if (premiumToUse > gems) { setError('Not enough premium gems for the remainder.'); return; }
    setSpending(bonusKey);
    setError(null);
    try {
      const r = await fetch(`${BASE}api/whop/spend`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bonusKey, amount, boundAmount: boundToUse }),
      });
      const data = await r.json();
      if (data.ok) {
        dispatch({ type: 'SET_GEM_BONUSES', payload: { gems: data.gems, bonuses: data.bonuses ?? {} } });
        if (boundToUse > 0) dispatch({ type: 'ADD_BOUND_GEMS', payload: { amount: -boundToUse } });
        setTimeout(saveGame, 0);
      } else {
        setError(data.error ?? 'Could not spend gems.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSpending(null);
    }
  }

  const plan10  = import.meta.env.VITE_WHOP_PLAN_10_GEMS  ?? 'plan_KoYlIAgIS4SFo';
  const plan120 = import.meta.env.VITE_WHOP_PLAN_120_GEMS ?? 'plan_MohilPSHCXWmP';

  return (
    <div className="p-3 space-y-4">
      {/* ── Gem Balances ── */}
      <div className="rounded-xl px-4 py-3 space-y-2" style={{ background: G.rowBg, border: G.sectionBdr }}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💎</span>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: G.accent }}>Premium Gems</div>
              <div className="text-xl font-bold" style={{ color: G.bright }}>{gems.toLocaleString()}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔮</span>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#a78bfa' }}>Bound Gems</div>
              <div className="text-xl font-bold" style={{ color: G.bright }}>{boundGems.toLocaleString()}</div>
            </div>
          </div>
        </div>
        <div className="text-[10px] pt-0.5" style={{ color: G.boneDim }}>
          Bound Gems drop in-game and are used first when spending. Total available: <span style={{ color: G.bone, fontWeight: 600 }}>{totalGems.toLocaleString()}</span>
        </div>
      </div>

      {/* ── Verify banner ── */}
      {verifying && (
        <div className="rounded-lg px-4 py-2 text-sm animate-pulse" style={{ background: G.rowBg, border: G.rowBdrHot, color: G.bright }}>
          ⏳ Verifying your purchase…
        </div>
      )}
      {verifyMsg && (
        <div className="rounded-lg px-4 py-2 text-sm" style={verifyMsg.startsWith('💎') ? { background: G.rowBg, border: G.rowBdrHot, color: G.bone } : { background: 'rgba(50,15,15,0.4)', border: '1px solid rgba(184,122,122,0.4)', color: '#f87171' }}>
          {verifyMsg}
        </div>
      )}

      {/* ── Buy Gems ── */}
      <div>
        <div className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: G.accent }}>Buy Gems</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => handleBuy(plan10)}
            disabled={loading}
            className="flex flex-col items-center gap-1 rounded-xl py-3 px-2 transition-all active:scale-95 disabled:opacity-50"
            style={{ background: G.ash, border: G.rowBdr }}
          >
            <span className="text-2xl">💎</span>
            <span className="font-bold text-sm" style={{ color: G.bone }}>10 Gems</span>
            <span className="text-xs" style={{ color: G.boneDim }}>$1.00</span>
          </button>
          <button
            onClick={() => handleBuy(plan120)}
            disabled={loading}
            className="relative flex flex-col items-center gap-1 rounded-xl py-3 px-2 transition-all active:scale-95 disabled:opacity-50"
            style={{ background: 'rgba(74,100,128,0.25)', border: G.rowBdrHot }}
          >
            <div className="absolute -top-2 text-[12px] font-bold px-2 py-0.5 rounded-full" style={{ background: G.accent, color: G.bright }}>BEST VALUE</div>
            <span className="text-2xl">💎💎</span>
            <span className="font-bold text-sm" style={{ color: G.bright }}>120 Gems</span>
            <span className="text-xs" style={{ color: G.boneDim }}>$10.00</span>
          </button>
        </div>
        {error && <div className="text-xs mt-1" style={{ color: G.neg }}>{error}</div>}
      </div>

      {/* ── Bonus Upgrades ── */}
      <div>
        <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: G.accent }}>Bonus Upgrades</div>
        <div className="text-xs mb-2" style={{ color: G.boneDim }}>1% per 10 gems · max 200% each</div>
        <div className="space-y-1.5">
          {GEM_BONUSES.map(b => {
            const spent = gemBonuses[b.key] ?? 0;
            const pct   = (spent / 10); // percentage points
            const maxed = spent >= MAX_GEMS_PER_BONUS;
            const pctBar = Math.min(100, (spent / MAX_GEMS_PER_BONUS) * 100);
            const inputAmt = spendAmt[b.key] ?? 10;
            return (
              <div key={b.key} className="rounded-lg px-3 py-2" style={{ background: G.rowBg, border: G.rowBdr }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">{b.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: G.bone }}>{b.label}</span>
                      <span className="text-xs font-bold" style={{ color: maxed ? G.bright : G.accent }}>
                        +{pct.toFixed(0)}% {maxed && <span className="text-[12px]" style={{ color: G.boneDim }}>MAX</span>}
                      </span>
                    </div>
                    <div className="w-full rounded-full h-1 mt-0.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div
                        className="h-1 rounded-full transition-all"
                        style={{ width: `${pctBar}%`, background: maxed ? G.bright : G.accent }}
                      />
                    </div>
                  </div>
                </div>
                {!maxed && (
                  <div className="flex items-center gap-1 mt-1">
                    <input
                      type="number"
                      min={10}
                      max={Math.min(MAX_GEMS_PER_BONUS - spent, totalGems)}
                      step={10}
                      value={inputAmt}
                      onChange={e => setSpendAmt(prev => ({ ...prev, [b.key]: Math.max(10, Number(e.target.value)) }))}
                      className="w-16 text-xs rounded px-1.5 py-0.5 focus:outline-none"
                      style={{ background: G.ashDim, border: G.rowBdr, color: G.bone }}
                    />
                    <span className="text-[12px]" style={{ color: G.boneDim }}>gems</span>
                    <button
                      onClick={() => handleSpend(b.key)}
                      disabled={spending === b.key || totalGems < inputAmt}
                      className="ml-auto text-xs font-semibold px-2 py-0.5 rounded transition-all active:scale-95 disabled:opacity-40"
                      style={{ background: G.ash, color: G.bright, border: G.rowBdrHot }}
                    >
                      {spending === b.key ? '…' : `Spend (+${(inputAmt/10).toFixed(0)}%)`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── tabs ─────────────────────────────────────────────────────────── */
