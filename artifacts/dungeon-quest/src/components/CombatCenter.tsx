import { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { wSetTimeout, wClearTimer, wSetInterval } from '@/lib/workerTimer';
import { useGame } from '@/game/useGame';
import { ZONES, WEAPONS, ENEMY_IMAGES, RARITY_TIERS, ENEMY_REWARD_BONUS, VOID_ZONE_ID, BEYOND_ARENA_ID, getPotionCount, GATHER_NODE_INFO, FIELD_NODE_TIERS, FIELD_NODE_DROPS, FIELD_DROP_RATES, rollFieldDrop } from '@/game/data';
import { MATERIAL_BY_ID } from '@/game/craftingData';
import { computeGatheringBonuses } from '@/game/gatheringGearData';
import { isMeadowWindowActive } from '@/lib/meadowWindowUtils';

import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { EnemySprite } from './CharacterSprite';
import { fmtN } from '@/lib/utils';

const FIELD_GATHER_MS = 10_000;

const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  accent:     '#4a6278',
  bone:       '#b8c8d8',
  boneDim:    '#a8c0d0',
  bright:     '#8aaac8',
};

function fmtGather(n: number): string {
  if (n === 0) return '0';
  return parseFloat(n.toFixed(3)).toString();
}

function fmtC(n: number): string {
  if (n >= 1_000_000_000_000) return (n / 1_000_000_000_000).toFixed(3).replace(/\.?0+$/, '') + 'T';
  if (n >= 1_000_000_000)     return (n / 1_000_000_000).toFixed(3).replace(/\.?0+$/, '') + 'B';
  if (n >= 1_000_000)         return (n / 1_000_000).toFixed(3).replace(/\.?0+$/, '') + 'M';
  if (n >= 10_000)            return (n / 1_000).toFixed(3).replace(/\.?0+$/, '') + 'K';
  return n.toLocaleString();
}

// Zone background images — zones 0–13 have art; others fall back to the CSS class gradient.
const ZONE_BG_IMAGES: Record<number, string> = {
  0:  '/enemies/dark woods.jpg',
  1:  '/enemies/dark caves.jpg',
  2:  '/enemies/graveyard.jpg',
  3:  '/enemies/haunted castle.jpg',
  4:  '/enemies/demon realm.jpg',
  5:  '/enemies/frozen tundra.jpg',
  6:  '/enemies/volcanic crater.jpg',
  7:  '/enemies/sunken ruins.jpg',
  8:  '/enemies/cursed swamp.jpg',
  9:  '/enemies/shadow realm.jpg',
  10: '/enemies/crystal cavern.jpg',
  11: '/enemies/sky fortress.jpg',
  12: '/enemies/meadow.jpg',
  13: '/enemies/dragons den.jpg',
};

const ZONE_BG_CLASSES = [
  'zone-forest','zone-cave','zone-castle','zone-demon',
  'zone-tundra','zone-volcanic','zone-sunken','zone-swamp',
  'zone-shadow','zone-crystal','zone-sky','zone-meadow',
  'zone-dragon','zone-abyss','zone-plague','zone-temple',
  'zone-void','zone-celestial','zone-chaos','zone-infernal',
  'zone-astral','zone-blood','zone-nexus','zone-iron',
  'zone-purgatory','zone-eternalfrost','zone-ghostrealm','zone-necropolis',
  'zone-lavathrone','zone-stormcitadel','zone-jungle','zone-dread',
  'zone-shattered','zone-twilightabyss','zone-underworldgate','zone-empire',
  'zone-warprift','zone-titans','zone-godsdomain','zone-omegawaste',
  'zone-soulforge','zone-demonlord','zone-voidlord','zone-dimbreak',
  'zone-eternity','zone-absvoid','zone-creation','zone-finalabyss',
  'zone-singular','zone-origin',
];

interface FieldPopup { id: number; amount: number; outcome: 'normal' | 'crit' | 'omega' | 'fail'; materialEmoji: string; materialLabel: string; materialColor: string }
interface SessionDrop { emoji: string; label: string; rarity: string; color: string; qty: number }
interface GatherSession { type: string; tier: number; startedAt: number; omegas: number; crits: number; fails: number; drops: Record<string, SessionDrop>; totalGathered: number }
type GatherSummary = GatherSession & { gathered: number; endedAt: number }
interface DropFeedEntry { id: number; emoji: string; label: string; rarity: string; color: string; qty: number; outcome: 'normal' | 'crit' | 'omega' | 'fail' }

const RARITY_RANK: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, very_rare: 3, scarce: 4,
  epic: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

interface CombatCenterProps {
  autoAttack: boolean;
  setAutoAttack: React.Dispatch<React.SetStateAction<boolean>>;
  speedMultiplier?: number;
  showCombatDrop?: boolean;
  showCombatNodes?: boolean;
  announcementsEnabled?: boolean;
  showPopups?: boolean;
}

export function CombatCenter({ autoAttack, setAutoAttack, speedMultiplier = 1, showCombatDrop = true, showCombatNodes = true, announcementsEnabled = true, showPopups = true }: CombatCenterProps) {
  const { state, dispatch, handleAttack, handlePotion, locked, playerBoost, omegaBoost, gatherEvent } = useGame();
  const { player, enemy, zone, phase } = state;

  const potionHoldRef = useRef<number | null>(null);
  const stopPotionHold = useCallback(() => {
    if (potionHoldRef.current !== null) { wClearTimer(potionHoldRef.current); potionHoldRef.current = null; }
  }, []);
  const startPotionHold = useCallback(() => {
    handlePotion();
    potionHoldRef.current = wSetInterval(handlePotion, 100);
  }, [handlePotion]);
  useEffect(() => stopPotionHold, [stopPotionHold]);

  const [zerkSecsLeft, setZerkSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.zerkExpiry) { setZerkSecsLeft(0); return; }
    const tick = () => setZerkSecsLeft(Math.max(0, Math.ceil((state.zerkExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.zerkExpiry]);

  const [rageSecsLeft, setRageSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.rageExpiry) { setRageSecsLeft(0); return; }
    const tick = () => setRageSecsLeft(Math.max(0, Math.ceil((state.rageExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.rageExpiry]);

  const [ironSecsLeft, setIronSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.ironskinExpiry) { setIronSecsLeft(0); return; }
    const tick = () => setIronSecsLeft(Math.max(0, Math.ceil((state.ironskinExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.ironskinExpiry]);

  const [burstSecsLeft, setBurstSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.burstExpiry) { setBurstSecsLeft(0); return; }
    const tick = () => setBurstSecsLeft(Math.max(0, Math.ceil((state.burstExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.burstExpiry]);

  const [overflowSecsLeft, setOverflowSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.overflowExpiry) { setOverflowSecsLeft(0); return; }
    const tick = () => setOverflowSecsLeft(Math.max(0, Math.ceil((state.overflowExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.overflowExpiry]);

  const [exhaustSecsLeft, setExhaustSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.exhaustionExpiry) { setExhaustSecsLeft(0); return; }
    const tick = () => setExhaustSecsLeft(Math.max(0, Math.ceil((state.exhaustionExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.exhaustionExpiry]);

  // ── Crafted potion countdowns ────────────────────────────────────────────
  const [xpPotSecsLeft, setXpPotSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.combatXpPotionExpiry) { setXpPotSecsLeft(0); return; }
    const tick = () => setXpPotSecsLeft(Math.max(0, Math.ceil((state.combatXpPotionExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.combatXpPotionExpiry]);

  const [ragePotSecsLeft, setRagePotSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.combatRagePotionExpiry) { setRagePotSecsLeft(0); return; }
    const tick = () => setRagePotSecsLeft(Math.max(0, Math.ceil((state.combatRagePotionExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.combatRagePotionExpiry]);

  const [blitzPotSecsLeft, setBlitzPotSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.combatBlitzPotionExpiry) { setBlitzPotSecsLeft(0); return; }
    const tick = () => setBlitzPotSecsLeft(Math.max(0, Math.ceil((state.combatBlitzPotionExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.combatBlitzPotionExpiry]);

  const [bgMode, setBgMode] = useState(false);

  const [_nodeTick, setNodeTick] = useState(0);
  const [fieldAutoGather, setFieldAutoGather] = useState(false);
  const [fieldPopups, setFieldPopups] = useState<FieldPopup[]>([]);
  const [dropFeed, setDropFeed] = useState<DropFeedEntry[]>([]);
  const [fieldGatherStartTime, setFieldGatherStartTime] = useState<number | null>(null);
  const fieldGatherStartRef = useRef<number | null>(null);
  const fieldPopupCounter = useRef(0);
  const dropFeedCounter = useRef(0);
  const activeNode = (state.fieldNodes ?? []).find(n => n.active) ?? null;
  const fieldNodeRef = useRef(activeNode);
  fieldNodeRef.current = activeNode;
  const fieldNodesRef = useRef(state.fieldNodes ?? []);
  fieldNodesRef.current = state.fieldNodes ?? [];
  const meadowNodeLevelRef = useRef(state.meadowNodeLevel);
  meadowNodeLevelRef.current = state.meadowNodeLevel;
  // Always-current refs so handleGather can read live values without being a dep
  const stateRef = useRef(state);
  stateRef.current = state;
  const gatherEventRef  = useRef(gatherEvent);  gatherEventRef.current  = gatherEvent;
  const omegaBoostRef   = useRef(omegaBoost);   omegaBoostRef.current   = omegaBoost;
  const playerBoostRef  = useRef(playerBoost);  playerBoostRef.current  = playerBoost;
  // Rush active: when Zerk upgrade fires, gather interval drops from 10s → 3s for 2 min
  const [rushActive, setRushActive] = useState(false);
  useEffect(() => {
    const rushUntil = state.meadowRushUntil ?? 0;
    if (rushUntil <= Date.now()) { setRushActive(false); return; }
    setRushActive(true);
    const id = wSetTimeout(() => setRushActive(false), rushUntil - Date.now());
    return () => wClearTimer(id);
  }, [state.meadowRushUntil]);
  const gatherMs = rushActive ? 3_000 : 10_000;
  const prevActiveRef = useRef<typeof activeNode>(null);
  const gatherSessionRef = useRef<GatherSession | null>(null);
  const [gatherSummary, setGatherSummary] = useState<GatherSummary | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setNodeTick(t => t + 1);
      const now = Date.now();
      fieldNodesRef.current.filter(n => !n.active && now > n.expiresAt).forEach(n => {
        dispatch({ type: 'FIELD_NODE_EXPIRE', payload: { id: n.id } });
      });
    }, 1000);
    return () => clearInterval(id);
  }, [dispatch]);

  useEffect(() => {
    const prev = prevActiveRef.current;
    prevActiveRef.current = activeNode;
    if (!prev?.active && activeNode?.active) {
      gatherSessionRef.current = {
        type: activeNode.type, tier: activeNode.tier,
        startedAt: Date.now(), omegas: 0, crits: 0, fails: 0, drops: {}, totalGathered: 0,
      };
    } else if (prev?.active && !activeNode?.active) {
      if (gatherSessionRef.current) {
        setGatherSummary({ ...gatherSessionRef.current, gathered: gatherSessionRef.current.totalGathered, endedAt: Date.now() });
        gatherSessionRef.current = null;
      }
      setFieldAutoGather(false);
      setFieldPopups([]);
      setDropFeed([]);
    }
  }, [activeNode?.active, activeNode?.id]);

  useEffect(() => {
    if (!gatherSummary) return;
    const id = wSetTimeout(() => setGatherSummary(null), 20000);
    return () => wClearTimer(id);
  }, [gatherSummary]);

  const handleGather = useCallback(() => {
    const fn = fieldNodeRef.current;
    if (!fn?.active) return;
    const st = stateRef.current;
    const gType = fn.type as 'forest' | 'mountain' | 'quarry' | 'fishing';

    // ── Roll material drop ──
    const material = rollFieldDrop(gType);

    // ── Roll outcome (crit / omega / fail / normal) ──
    const r = Math.random();
    let outcome: FieldPopup['outcome'];
    const _ge = gatherEventRef.current;
    const _evActive   = _ge.active && _ge.remainingMs > 0;
    const _omegaThresh = _evActive && _ge.omegaChance > 0 ? _ge.omegaChance : 0.0002;
    const _critThresh  = _omegaThresh + (_evActive && _ge.critChance > 0 ? _ge.critChance : 0.0508);
    const _failThresh  = _critThresh + 0.010;
    if      (r < _omegaThresh) outcome = 'omega';
    else if (r < _critThresh)  outcome = 'crit';
    else if (r < _failThresh)  outcome = 'fail';
    else                       outcome = 'normal';

    // ── Raw base amount (before any bonuses) ──
    const base = Math.max(1, Math.floor(
      (material.minQty + Math.floor(Math.random() * (material.maxQty - material.minQty + 1))) * 0.5
    ));
    const rawAmount = outcome === 'omega' ? base * 15 : outcome === 'crit' ? base * 2 : outcome === 'fail' ? 0 : base;

    // ── Apply all gathering bonuses (mirrors reducer logic exactly) ──
    const meadowUpg    = (st.zoneUpgrades ?? {})[12] ?? {};
    const fBaseLv      = (meadowUpg[`${gType}_base`] ?? 0) as number;
    const fTwinLv      = (meadowUpg[`${gType}_twin`] ?? 0) as number;
    const gatherLevel  = Math.max(1, (st.meadowNodeLevel ?? {})[gType] ?? 1);
    const levelYieldBonus = 1 + gatherLevel * 0.001;

    let displayAmount = rawAmount;

    // 1. Gathering Tower base yield
    if (fBaseLv > 0 && displayAmount > 0) displayAmount *= (1 + 0.05 * fBaseLv);

    // 2. Twin proc — roll here so popup and reducer share the same result
    const twinFired = fTwinLv > 0 && displayAmount > 0 && Math.random() < 0.005 * fTwinLv;
    if (twinFired) displayAmount *= 2;

    // 3. Gather Rush (Zerk upgrade active)
    if ((st.meadowRushUntil ?? 0) > Date.now() && displayAmount > 0) displayAmount *= 2;

    // 4. Gather Rage tonic
    if ((st.gatherRagePotionTicksLeft ?? 0) > 0 && displayAmount > 0)
      displayAmount *= (st.gatherRagePotionMult ?? 1);

    // 5. Gathering gear yield bonus
    const { yieldMult: gearYieldMult } = computeGatheringBonuses(st.gatheringEquipment ?? {});
    if (gearYieldMult > 1 && displayAmount > 0) displayAmount *= gearYieldMult;

    // 6. Meadow Potion (event window)
    if ((st.meadowPotionExpiry ?? 0) > Date.now() && isMeadowWindowActive() && displayAmount > 0)
      displayAmount *= 2;

    // 7. Gathering level yield bonus (+0.1% per level)
    if (displayAmount > 0) displayAmount *= levelYieldBonus;

    displayAmount = Math.round(displayAmount * 1000) / 1000;

    // ── Field node omega → trigger world XP boost + world chat ──
    if (outcome === 'omega') {
      const pName = stateRef.current.player?.name;
      if (announcementsEnabled && pName && pName !== 'Hero') {
        const msg = `⚡ ${pName} hit an OMEGA gather on a Field Node! ${material.emoji} ×${displayAmount} ${material.label} — incredible! ⚡`;
        fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: '🌍 World', message: msg }),
        }).catch(() => {});
      }
      fetch('/api/omega-boost/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggeredBy: stateRef.current.player?.name ?? 'A player', node: `${material.label} Field Node` }),
      }).catch(() => {});
    }

    // ── Dispatch to reducer with twin result so it doesn't re-roll ──
    const _pb = playerBoostRef.current;
    const _ob = omegaBoostRef.current;
    const _pbXp = (_pb.active && _pb.remainingMs > 0) ? _pb.xpMultiplier : 1;
    const _obXp = (_ob.active && _ob.remainingMs > 0) ? 10 : 1;
    const _gXpMult = _pbXp * _obXp;
    dispatch({ type: 'FIELD_NODE_GATHER', payload: { amount: rawAmount, materialKey: material.key, xpMult: _gXpMult, outcome: outcome === 'fail' ? 'normal' : outcome, twinFired } });

    // ── Session tracking (use displayAmount for accuracy) ──
    if (gatherSessionRef.current) {
      if      (outcome === 'omega') gatherSessionRef.current.omegas++;
      else if (outcome === 'crit')  gatherSessionRef.current.crits++;
      else if (outcome === 'fail')  gatherSessionRef.current.fails++;
      if (displayAmount > 0) {
        if (material.rarity === 'common') gatherSessionRef.current.totalGathered += displayAmount;
        const d = gatherSessionRef.current.drops;
        if (d[material.key]) d[material.key] = { ...d[material.key], qty: d[material.key].qty + displayAmount };
        else d[material.key] = { emoji: material.emoji, label: material.label, rarity: material.rarity, color: material.color, qty: displayAmount };
      }
    }

    // ── Floating popup — show fully bonused amount ──
    const popId = ++fieldPopupCounter.current;
    setFieldPopups(prev => [...prev, { id: popId, amount: displayAmount, outcome, materialEmoji: material.emoji, materialLabel: material.label, materialColor: material.color }]);
    const dur = outcome === 'omega' ? 2500 : outcome === 'crit' ? 2000 : 1200;
    setTimeout(() => setFieldPopups(prev => prev.filter(p => p.id !== popId)), dur);

    // ── Drop feed — show fully bonused amount ──
    if (displayAmount > 0) {
      const fid = ++dropFeedCounter.current;
      setDropFeed(prev => [{ id: fid, emoji: material.emoji, label: material.label, rarity: material.rarity, color: material.color, qty: displayAmount, outcome }, ...prev].slice(0, 12));
    }
  }, [dispatch]);

  useEffect(() => {
    if (!fieldAutoGather || !activeNode) {
      fieldGatherStartRef.current = null;
      setFieldGatherStartTime(null);
      return;
    }
    const startNow = Date.now();
    fieldGatherStartRef.current = startNow;
    setFieldGatherStartTime(startNow);
    // progress-bar update every 100ms
    const progressId = setInterval(() => setNodeTick(n => n + 1), 100);
    // fire a gather every gatherMs (3s during rush, 10s normally)
    const gatherId = wSetInterval(() => {
      handleGather();
      const next = Date.now();
      fieldGatherStartRef.current = next;
      setFieldGatherStartTime(next);
    }, gatherMs);
    return () => {
      clearInterval(progressId);
      wClearTimer(gatherId);
      fieldGatherStartRef.current = null;
      setFieldGatherStartTime(null);
    };
  }, [fieldAutoGather, !!activeNode, handleGather, gatherMs]);

  const [chargeKey, setChargeKey] = useState(0);
  const prevLockedRef = useRef(locked);
  useEffect(() => {
    if (!prevLockedRef.current && locked && phase !== 'player-dead') setChargeKey(k => k + 1);
    prevLockedRef.current = locked;
  }, [locked, phase]);

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zerkActive = zerkSecsLeft > 0;
  const autoRef = useRef(autoAttack);
  autoRef.current = autoAttack;

  const gatheringActive = !!activeNode || !!gatherSummary;

  useEffect(() => {
    if (!autoAttack || locked || playerDead || !!activeNode) return;
    const delay = Math.max(50, Math.round((zerkActive ? 125 : 500) / speedMultiplier));
    const id = wSetTimeout(() => { if (autoRef.current) handleAttack(); }, delay);
    return () => wClearTimer(id);
  }, [autoAttack, locked, playerDead, activeNode, handleAttack, zerkActive, speedMultiplier]);

  // Auto-potion: fires every 1 s whenever auto-potion is enabled; the reducer
  // decides whether conditions (HP%, alive, has potions) are actually met.
  useEffect(() => {
    if (!state.autoPotionEnabled) return;
    const id = wSetInterval(() => { dispatch({ type: 'USE_POTION_AUTO' }); }, 1000);
    return () => wClearTimer(id);
  }, [state.autoPotionEnabled, dispatch]);

  const zoneData        = ZONES[zone.zoneId] ?? ZONES[0];
  const zoneBg          = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';
  const pitMode         = state.pitMode;
  const rarity          = enemy.rarityTier !== undefined ? RARITY_TIERS[enemy.rarityTier] : null;
  const weapon          = WEAPONS[player.equipment.weaponTier];
  const killsToAdvance  = pitMode ? Infinity : (zoneData.killsToAdvance ?? Infinity);
  const kills           = state.enemyKillCounts?.[enemy.name] ?? 0;
  const killBonus       = Math.floor(kills / 500);
  const isHuntLocked    = state.targetEnemyName === enemy.name;
  const rewardMult      = enemy.rewardMult ?? 1;
  const bonus           = ENEMY_REWARD_BONUS[enemy.name];
  const bonusMult       = bonus?.mult ?? 1;
  const approxGold      = Math.round((5 + enemy.level * 3) * 0.5 * rewardMult * bonusMult);
  const approxXp        = Math.round((10 + enemy.level * 5) * 0.5 * rewardMult * bonusMult);

  const zoneName = pitMode ? `WAVE ${state.pitWave}` :
    zone.zoneId === BEYOND_ARENA_ID ? 'Combat Arena' :
    zone.zoneId === VOID_ZONE_ID ? 'The Void' :
    zoneData.name;
  const zoneLabel = pitMode ? '⚔ THE PIT' :
    zone.zoneId === BEYOND_ARENA_ID || zone.zoneId === VOID_ZONE_ID ? '🌟 THE BEYOND' :
    `ZONE ${zone.zoneId + 1}`;

  return (
    <div className={`flex flex-col h-full relative overflow-hidden ${zoneBg}`}>


      {/* ── Field node full-screen gathering overlay ── */}
      {activeNode && (() => {
        const fn = activeNode;
        const nInfo = GATHER_NODE_INFO[fn.type as 'forest'|'mountain'|'quarry'|'fishing'];
        const tierDef = FIELD_NODE_TIERS[fn.tier - 1];
        const gatherLevel = Math.max(1, (state.meadowNodeLevel ?? {})[fn.type] ?? 1);
        const gatherXp    = (state.meadowNodeXp ?? {})[fn.type] ?? 0;
        const xpRequired  = Math.floor(41 * Math.pow(2, gatherLevel - 1));
        const xpPct       = Math.min(100, (gatherXp / xpRequired) * 100);
        const border      = `${nInfo.color}88`;

        const gatherElapsed = fieldAutoGather && fieldGatherStartTime != null
          ? Math.min(gatherMs, Date.now() - fieldGatherStartTime)
          : 0;
        const gatherPct = (gatherElapsed / gatherMs) * 100;
        const gatherSecsLeft = fieldAutoGather && fieldGatherStartTime != null
          ? Math.max(0, Math.ceil((gatherMs - gatherElapsed) / 1000))
          : null;

        const lastPop = fieldPopups[fieldPopups.length - 1] ?? null;
        const showOmega = lastPop?.outcome === 'omega';
        const showCrit  = lastPop?.outcome === 'crit';

        return (
          <div
            className="absolute top-0 right-0 bottom-0 z-30 flex flex-col"
            style={{
              left: playerDead ? 0 : (pitMode ? 108 : 90),
              background: 'rgba(0,10,5,0.94)',
              backdropFilter: 'blur(3px)',
            }}
          >
            {/* ── OMEGA full-screen flash ── */}
            <AnimatePresence>
              {showOmega && (
                <motion.div
                  key={`omega-${lastPop!.id}`}
                  className="absolute inset-0 pointer-events-none z-10"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  style={{ background: 'radial-gradient(ellipse at 50% 30%, rgba(253,224,71,0.22) 0%, rgba(0,0,0,0) 70%)' }}
                />
              )}
            </AnimatePresence>

            {/* ── Floating gather numbers — full-overlay layer, always on top ── */}
            {/* Anchored ~40% from the bottom (node card area), floats upward over everything */}
            <div className="absolute inset-0 pointer-events-none z-50">
              <AnimatePresence>
                {showPopups && fieldPopups.map((p, i) => {
                  const isOmega = p.outcome === 'omega';
                  const isCrit  = p.outcome === 'crit';
                  const isFail  = p.outcome === 'fail';
                  const popColor = isFail ? '#fca5a5' : isOmega ? '#fde047' : isCrit ? '#86efac' : p.materialColor;
                  const popSize  = isOmega ? 24 : isCrit ? 20 : isFail ? 15 : 17;
                  const popLabel = isFail ? '✕ Miss!' : `+${fmtGather(p.amount)} ${p.materialEmoji}${isOmega ? ' ⚡' : isCrit ? ' ✦' : ''}`;
                  // 9 evenly-spaced slots so the 8th+ popup doesn't reuse slot 0
                  const offsetX  = ((i % 9) - 4) * 28;
                  return (
                    <motion.div
                      key={p.id}
                      className="absolute whitespace-nowrap select-none"
                      style={{
                        color: popColor,
                        fontSize: `${popSize}px`,
                        fontWeight: 900,
                        textShadow: `0 0 16px ${popColor}`,
                        bottom: '40%',
                        left: `calc(50% + ${offsetX}px)`,
                        transform: 'translateX(-50%)',
                        zIndex: 50,
                      }}
                      initial={{ opacity: 0, y: 0, scale: 0.6 }}
                      animate={{ opacity: 1, y: isOmega ? -120 : isCrit ? -90 : -65, scale: isOmega ? 1.35 : isCrit ? 1.18 : 1 }}
                      exit={{ opacity: 0, y: isOmega ? -160 : isCrit ? -120 : -90 }}
                      transition={{ duration: isOmega ? 0.65 : isCrit ? 0.5 : 0.4, ease: 'easeOut' }}
                    >
                      {popLabel}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* ── CRIT / OMEGA banners — full-overlay layer ── */}
            <AnimatePresence>
              {showPopups && showOmega && (
                <motion.div
                  key={`omega-lbl-${lastPop!.id}`}
                  className="absolute inset-x-0 pointer-events-none z-50 flex flex-col items-center gap-1"
                  style={{ top: '18%' }}
                  initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.2 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                >
                  <span style={{ fontSize: '40px', lineHeight: 1, filter: 'drop-shadow(0 0 22px #fde047)' }}>⚡</span>
                  <span className="text-[15px] font-black uppercase tracking-[0.22em]"
                    style={{ color: '#fde047', textShadow: '0 0 18px #fde047' }}>
                    OMEGA
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {showPopups && showCrit && !showOmega && (
                <motion.div
                  key={`crit-${lastPop!.id}`}
                  className="absolute inset-x-0 pointer-events-none z-50 flex justify-center"
                  style={{ top: '22%' }}
                  initial={{ y: 10, opacity: 0, scale: 0.85 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -6, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <div className="px-5 py-1.5 rounded-full whitespace-nowrap"
                    style={{ background: 'rgba(134,239,172,0.15)', border: '1px solid rgba(134,239,172,0.5)', color: '#86efac', textShadow: '0 0 12px #86efac' }}>
                    <span className="text-[14px] font-black uppercase tracking-widest">✦ Critical Gather!</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Divider under top edge */}
            <div style={{ height: '1px', background: `linear-gradient(to right, transparent, ${nInfo.color}33, transparent)`, flexShrink: 0 }} />

            {/* ── Tower bonus strip ── */}
            {(() => {
              const zUpg  = (state.zoneUpgrades ?? {})[zone.zoneId] ?? {};
              const gUpg  = (state.zoneUpgrades ?? {})[12] ?? {};        // Gathering Tower lives on zone 12
              const nt    = fn.type as 'forest' | 'mountain' | 'quarry' | 'fishing';
              type Chip = { emoji: string; label: string; color: string; group: 'zone' | 'gather' };
              const chips: Chip[] = [];

              // ── Zone Tower chips (node_spawn / node_size / node_rarity) ──
              const spawnLv  = (zUpg['node_spawn']  ?? 0) as number;
              const sizeLv   = (zUpg['node_size']   ?? 0) as number;
              const rarityLv = (zUpg['node_rarity'] ?? 0) as number;
              if (spawnLv > 0) {
                const ft = Math.floor(spawnLv / 100), rem = spawnLv % 100;
                const pct = ((ft > 0 ? 0.4 * (Math.pow(1.25, ft) - 1) : 0) + 0.001 * Math.pow(1.25, ft) * rem) * 100;
                chips.push({ emoji: '🌿', label: `+${pct.toFixed(2).replace(/\.?0+$/, '')}% spawn`, color: '#34d399', group: 'zone' });
              }
              if (sizeLv > 0) {
                const ft = Math.floor(sizeLv / 100), rem = sizeLv % 100;
                const attempts = Math.round((ft > 0 ? 500 * (Math.pow(1.2, ft) - 1) : 0) + Math.pow(1.2, ft) * rem);
                chips.push({ emoji: '🪨', label: `+${attempts} attempts`, color: '#fb923c', group: 'zone' });
              }
              if (rarityLv > 0) {
                const ft = Math.floor(rarityLv / 100), rem = rarityLv % 100;
                const pct = ((ft > 0 ? 0.75 * (Math.pow(1.2, ft) - 1) : 0) + 0.0015 * Math.pow(1.2, ft) * rem) * 100;
                chips.push({ emoji: '✨', label: `+${pct.toFixed(2).replace(/\.?0+$/, '')}% tier`, color: '#c084fc', group: 'zone' });
              }

              // ── Gathering Tower chips (type-specific, global effect on every node of this type) ──
              const baseLv = (gUpg[`${nt}_base`] ?? 0) as number;
              const twinLv = (gUpg[`${nt}_twin`] ?? 0) as number;
              const zerkLv = (gUpg[`${nt}_zerk`] ?? 0) as number;
              const veinLv = (gUpg[`${nt}_vein`] ?? 0) as number;
              if (baseLv > 0) chips.push({ emoji: '🌾', label: `+${baseLv * 5}% yield`,                                        color: '#4ade80', group: 'gather' });
              if (twinLv > 0) chips.push({ emoji: '⚡', label: `${(twinLv * 0.5).toFixed(1).replace(/\.0$/, '')}% twin`,       color: '#fbbf24', group: 'gather' });
              if (zerkLv > 0) chips.push({ emoji: '🔥', label: `${(zerkLv * 0.3).toFixed(1).replace(/\.0$/, '')}% rush`,       color: '#f97316', group: 'gather' });
              if (veinLv > 0) chips.push({ emoji: '💎', label: `+${(veinLv * 0.5).toFixed(1).replace(/\.0$/, '')}% rare drop`, color: '#a78bfa', group: 'gather' });

              // ── Rush active badge ──
              const rushActive = (state.meadowRushUntil ?? 0) > Date.now();
              if (rushActive) {
                const secsLeft = Math.ceil(((state.meadowRushUntil ?? 0) - Date.now()) / 1000);
                chips.push({ emoji: '🔥', label: `RUSH ×2 (${secsLeft}s)`, color: '#fbbf24', group: 'gather' });
              }

              if (chips.length === 0) return null;

              const zoneChips    = chips.filter(c => c.group === 'zone');
              const gatherChips  = chips.filter(c => c.group === 'gather');

              return (
                <div
                  className="flex items-center gap-2 px-3 flex-shrink-0 overflow-x-auto"
                  style={{ height: '34px', background: 'rgba(0,0,0,0.40)', borderBottom: `1px solid ${nInfo.color}18`, scrollbarWidth: 'none' }}
                >
                  {zoneChips.length > 0 && (
                    <>
                      <span className="text-xs font-black uppercase tracking-[0.18em] flex-shrink-0" style={{ color: '#6366f188' }}>🏰 Zone</span>
                      {zoneChips.map((c, i) => (
                        <span key={`z${i}`} className="text-xs font-bold tabular-nums whitespace-nowrap flex-shrink-0" style={{ color: c.color }}>
                          {c.emoji} {c.label}
                        </span>
                      ))}
                    </>
                  )}
                  {zoneChips.length > 0 && gatherChips.length > 0 && (
                    <span className="flex-shrink-0 text-xs" style={{ color: 'rgba(255,255,255,0.12)' }}>│</span>
                  )}
                  {gatherChips.length > 0 && (
                    <>
                      <span className="text-xs font-black uppercase tracking-[0.18em] flex-shrink-0" style={{ color: '#4ade8088' }}>🌿 Gather</span>
                      {gatherChips.map((c, i) => (
                        <span key={`g${i}`} className="text-xs font-bold tabular-nums whitespace-nowrap flex-shrink-0" style={{ color: c.color }}>
                          {c.emoji} {c.label}
                        </span>
                      ))}
                    </>
                  )}
                </div>
              );
            })()}

            {/* ── MIDDLE: node card + drop feed ── */}
            <div className="flex-1 min-h-0 flex items-start overflow-y-auto gap-3 px-4 py-3">

              {/* ── Node card ── */}
              <div
                className="relative rounded-2xl flex flex-col gap-2.5 p-4 flex-shrink-0"
                style={{
                  width: '220px',
                  background: 'rgba(0,18,8,0.92)',
                  border: `1px solid ${border}`,
                  boxShadow: `0 0 32px ${nInfo.glow}, inset 0 0 20px rgba(0,0,0,0.5)`,
                }}
              >
                {/* Header */}
                <div className="flex items-center gap-2.5">
                  {/* Animated node emoji — pulses during auto-gather */}
                  <motion.span
                    className="text-[40px] leading-none select-none flex-shrink-0"
                    style={{ filter: `drop-shadow(0 0 14px ${nInfo.color})` }}
                    animate={fieldAutoGather
                      ? { scale: [1, 1.15, 1], rotate: [0, 4, -4, 0] }
                      : { scale: 1, rotate: 0 }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    {nInfo.emoji}
                  </motion.span>
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-[15px] leading-tight uppercase tracking-wide" style={{ color: nInfo.color }}>
                      {nInfo.label} Node
                    </div>
                    <div className="text-[12px] font-semibold mt-0.5" style={{ color: 'rgba(203,213,225,0.65)' }}>
                      Gather Lv {gatherLevel} · {tierDef.label} T{fn.tier}
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: `${nInfo.color}22` }} />

                {/* Gathered */}
                <div className="leading-none">
                  <div className="text-[26px] font-black tabular-nums" style={{ color: nInfo.color }}>
                    +{Math.floor(fn.gathered)}
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-widest mt-0.5" style={{ color: 'rgba(203,213,225,0.9)' }}>
                    {nInfo.resource} gathered
                  </div>
                </div>

                {/* Gather progress bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-bold" style={{ color: 'rgba(203,213,225,0.9)' }}>
                    <span>{fieldAutoGather ? (gatherSecsLeft != null ? `Next in ${gatherSecsLeft}s` : 'Gathering…') : 'Manual mode'}</span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)' }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: `linear-gradient(90deg, ${nInfo.color}44, ${nInfo.color}cc, ${nInfo.color})` }}
                      animate={{ width: `${fieldAutoGather ? gatherPct : 0}%` }}
                      transition={{ duration: 0.1, ease: 'linear' }}
                    />
                  </div>
                </div>

                {/* XP bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1 font-medium" style={{ color: 'rgba(203,213,225,0.9)' }}>
                    <span>Gather XP — Lv {gatherLevel}</span>
                    <span className="tabular-nums">{gatherXp.toFixed(3).replace(/\.?0+$/, '')}/{xpRequired}</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.5)' }}>
                    <div className="h-full rounded-full"
                      style={{ width: `${xpPct}%`, background: `linear-gradient(90deg, ${nInfo.color}55, ${nInfo.color})`, transition: 'width 0.3s ease' }} />
                  </div>
                </div>

                {/* Avg XP per action */}
                {(() => {
                  const _nt   = fn.type as 'forest'|'mountain'|'quarry'|'fishing';
                  const _gUpg = (state.zoneUpgrades ?? {})[12] ?? {};
                  const _baseLv = (_gUpg[`${_nt}_base`] ?? 0) as number;
                  const _twinLv = (_gUpg[`${_nt}_twin`] ?? 0) as number;
                  // Expected base yield — use T1 common material (rolls ~99% of ticks)
                  const _primary = FIELD_NODE_DROPS[_nt][0];
                  const _avgBase = Math.max(1, Math.floor((_primary.minQty + _primary.maxQty) / 2 * 0.5));
                  let _avg = _avgBase;
                  // Layer 1 — Tower Abundance
                  if (_baseLv > 0) _avg *= (1 + 0.05 * _baseLv);
                  // Layer 2 — Twin (expected value: twinChance extra copy each tick)
                  if (_twinLv > 0) _avg *= (1 + 0.005 * _twinLv);
                  // Layer 3 — Zerk Rush ×2 if currently active
                  if ((state.meadowRushUntil ?? 0) > Date.now()) _avg *= 2;
                  // Layer 4 — Rage tonic
                  if ((state.gatherRagePotionTicksLeft ?? 0) > 0) _avg *= (state.gatherRagePotionMult ?? 1);
                  // Layer 5 — Gathering gear yield mult
                  const { yieldMult: _gYm } = computeGatheringBonuses(state.gatheringEquipment ?? {});
                  if (_gYm > 1) _avg *= _gYm;
                  // Layer 6 — Meadow potion during event
                  if ((state.meadowPotionExpiry ?? 0) > Date.now() && isMeadowWindowActive()) _avg *= 2;
                  // Layer 7 — Node level yield bonus
                  _avg *= (1 + gatherLevel * 0.001);
                  // XP = finalYield × 0.25 × xpTonic × levelXpBonus + titleBonus
                  const _xpTonic     = (state.gatherPotionTicksLeft ?? 0) > 0 ? (state.gatherPotionMult ?? 1) : 1;
                  const _levelXpBon  = 1 + gatherLevel * 0.001;
                  const _titleXp     = state.titleGatherXpBonus ?? 0;
                  const _avgXp       = _avg * 0.25 * _xpTonic * _levelXpBon + _titleXp;
                  const _fmt = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(2)}M` : n >= 1000 ? `${(n/1000).toFixed(2)}k` : n >= 10 ? n.toFixed(1) : n.toFixed(2);
                  return (
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'rgba(203,213,225,0.9)' }}>Avg XP / action</span>
                      <span className="text-[12px] font-black tabular-nums" style={{ color: '#67e8f9' }}>~{_fmt(_avgXp)}</span>
                    </div>
                  );
                })()}

                {/* Divider */}
                <div style={{ height: '1px', background: `${nInfo.color}22` }} />

                {/* Auto toggle + ticks left + Leave */}
                <div className="flex gap-2 items-stretch">
                  <button
                    onClick={() => setFieldAutoGather(a => !a)}
                    className="flex-1 py-2.5 rounded-xl text-[12px] font-black uppercase tracking-widest transition-all active:scale-95"
                    style={{
                      background: fieldAutoGather ? `${nInfo.color}1a` : 'rgba(0,20,8,0.6)',
                      border: `1px solid ${fieldAutoGather ? nInfo.color + '55' : border}`,
                      color: fieldAutoGather ? nInfo.color : nInfo.color + 'aa',
                      boxShadow: fieldAutoGather ? `0 0 14px ${nInfo.glow}` : 'none',
                    }}
                  >
                    ⚡ {fieldAutoGather ? 'Auto On' : 'Auto Off'}
                  </button>
                  <div className="flex flex-col items-center justify-center px-2.5 rounded-xl"
                    style={{
                      background: fn.attemptsLeft <= 2 ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.05)',
                      border: `1px solid ${fn.attemptsLeft <= 2 ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.08)'}`,
                      minWidth: '42px',
                    }}>
                    <span className="text-[18px] font-black tabular-nums leading-none"
                      style={{ color: fn.attemptsLeft <= 2 ? '#f87171' : '#e2e8f0' }}>
                      {fn.attemptsLeft}
                    </span>
                    <span className="text-xs uppercase tracking-widest font-bold" style={{ color: '#8aa8c0' }}>left</span>
                  </div>
                  <button
                    onClick={() => { setFieldAutoGather(false); dispatch({ type: 'FIELD_NODE_LEAVE' }); }}
                    className="py-2.5 px-3 rounded-xl text-[12px] font-black uppercase tracking-widest transition-all active:scale-95"
                    style={{ background: 'rgba(100,0,0,0.3)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}
                  >
                    ◼ Leave
                  </button>
                </div>
              </div>

              {/* ── Drop feed panel ── */}
              <div
                className="flex-1 min-w-0 self-stretch flex flex-col rounded-2xl overflow-hidden"
                style={{
                  background: 'rgba(2,12,6,0.75)',
                  border: `1px solid ${nInfo.color}22`,
                }}
              >
                {/* Feed header */}
                <div className="flex items-center justify-between px-3 py-2 flex-shrink-0"
                  style={{ borderBottom: `1px solid ${nInfo.color}18`, background: 'rgba(0,0,0,0.3)' }}>
                  <span className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: nInfo.color + 'bb' }}>
                    Recent Drops
                  </span>
                  {dropFeed.length === 0 && (
                    <span className="text-xs" style={{ color: '#a8c0d0' }}>gathering…</span>
                  )}
                </div>

                {/* Drop list */}
                <div className="flex-1 min-h-0 overflow-y-auto px-2 py-1.5 flex flex-col gap-1">
                  {dropFeed.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-1.5 opacity-40">
                      <span style={{ fontSize: '28px' }}>{nInfo.emoji}</span>
                      <span className="text-xs" style={{ color: '#a8c0d0' }}>
                        {fieldAutoGather ? 'First drop soon…' : 'Enable Auto to start'}
                      </span>
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {dropFeed.map(d => {
                        const rank = RARITY_RANK[d.rarity] ?? 0;
                        const isRare = rank >= 2;
                        const isEpic = rank >= 5;
                        const isLegendary = rank >= 7;
                        return (
                          <motion.div
                            key={d.id}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg flex-shrink-0"
                            style={{
                              background: isLegendary
                                ? `${d.color}18`
                                : isEpic
                                  ? `${d.color}10`
                                  : isRare
                                    ? 'rgba(255,255,255,0.04)'
                                    : 'rgba(255,255,255,0.02)',
                              border: isEpic
                                ? `1px solid ${d.color}40`
                                : isRare
                                  ? `1px solid ${d.color}22`
                                  : '1px solid rgba(255,255,255,0.04)',
                              boxShadow: isLegendary ? `0 0 10px ${d.color}30` : 'none',
                            }}
                            initial={{ opacity: 0, x: 24, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: -12 }}
                            transition={{ duration: 0.22, ease: 'easeOut' }}
                          >
                            <span style={{
                              fontSize: isEpic ? '20px' : '17px',
                              lineHeight: 1,
                              flexShrink: 0,
                              filter: isRare ? `drop-shadow(0 0 6px ${d.color})` : 'none',
                            }}>
                              {d.emoji}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold leading-tight truncate"
                                style={{ fontSize: isEpic ? '13px' : '12px', color: isRare ? d.color : '#94afc8' }}>
                                {d.label}
                              </div>
                              {isRare && (
                                <div className="text-xs uppercase tracking-wider font-semibold" style={{ color: d.color + '99' }}>
                                  {d.rarity.replace('_', ' ')}
                                </div>
                              )}
                            </div>
                            <span className="text-[13px] font-black tabular-nums flex-shrink-0"
                              style={{ color: isRare ? d.color : '#6a8a9a' }}>
                              ×{fmtGather(d.qty)}
                              {d.outcome === 'omega' ? ' ⚡' : d.outcome === 'crit' ? ' ✦' : ''}
                            </span>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Node session summary overlay ── */}
      {gatherSummary && (() => {
        const nInfo = GATHER_NODE_INFO[gatherSummary.type as 'forest'|'mountain'|'quarry'|'fishing'];
        const tierDef = FIELD_NODE_TIERS[gatherSummary.tier - 1];
        const elapsed = gatherSummary.endedAt - gatherSummary.startedAt;
        const mins = Math.floor(elapsed / 60000);
        const secs = Math.floor((elapsed % 60000) / 1000);
        const timeStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
        return (
          <div
            className="absolute inset-0 z-[35] flex flex-col items-center justify-center"
            style={{ background: 'rgba(13,17,23,0.88)', backdropFilter: 'blur(3px)' }}
          >
            <div
              className="flex flex-col items-center gap-2.5 px-5 py-4 rounded-2xl w-full max-w-[280px]"
              style={{ background: 'rgba(8,10,15,0.95)', border: `1px solid ${nInfo.color}44`, boxShadow: `0 0 40px ${nInfo.glow}44` }}
            >
              {/* Header row */}
              <div className="flex items-center gap-2.5 w-full">
                <span style={{ fontSize: '30px', lineHeight: 1, filter: `drop-shadow(0 0 10px ${nInfo.color})` }}>{nInfo.emoji}</span>
                <div className="flex-1 min-w-0 leading-tight">
                  <div className="text-xs font-black uppercase tracking-wider" style={{ color: tierDef.color }}>{tierDef.label}</div>
                  <div className="text-xs font-bold" style={{ color: nInfo.color }}>{nInfo.label} · Tier {gatherSummary.tier}</div>
                </div>
                <span className="text-[12px] font-black uppercase tracking-widest px-2 py-1 rounded-lg flex-shrink-0"
                  style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.28)' }}>
                  DONE
                </span>
              </div>

              <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />

              {/* Main stats */}
              <div className="w-full flex justify-around items-center py-1">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-2xl font-black tabular-nums leading-tight" style={{ color: nInfo.color, textShadow: `0 0 12px ${nInfo.glow}` }}>+{fmtGather(gatherSummary.gathered)}</span>
                  <span className="text-[12px] uppercase tracking-widest font-bold" style={{ color: '#94afc8' }}>{nInfo.resource}</span>
                </div>
                <div className="w-px self-stretch" style={{ background: 'rgba(255,255,255,0.07)' }} />
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-base font-black leading-tight" style={{ color: '#e2e8f0' }}>⏱ {timeStr}</span>
                  <span className="text-[12px] uppercase tracking-widest font-bold" style={{ color: '#94afc8' }}>elapsed</span>
                </div>
              </div>

              {/* Special outcomes — inline chips */}
              {(gatherSummary.omegas > 0 || gatherSummary.crits > 0 || gatherSummary.fails > 0) && (
                <div className="w-full flex flex-wrap gap-1.5">
                  {gatherSummary.omegas > 0 && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-black"
                      style={{ background: 'rgba(251,191,36,0.12)', color: '#fde047', border: '1px solid rgba(251,191,36,0.28)' }}>
                      ⚡ {gatherSummary.omegas}× Omega
                    </span>
                  )}
                  {gatherSummary.crits > 0 && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-black"
                      style={{ background: 'rgba(134,239,172,0.1)', color: '#86efac', border: '1px solid rgba(134,239,172,0.28)' }}>
                      ✦ {gatherSummary.crits}× Crit
                    </span>
                  )}
                  {gatherSummary.fails > 0 && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-bold"
                      style={{ background: 'rgba(239,68,68,0.07)', color: '#f87171', border: '1px solid rgba(239,68,68,0.18)' }}>
                      ✕ {gatherSummary.fails} missed
                    </span>
                  )}
                </div>
              )}

              {/* Materials — two-column grid */}
              {Object.keys(gatherSummary.drops).length > 0 && (() => {
                const rarityOrder = ['legendary','ancient','mythic','ultra_rare','scarce','very_rare','epic','rare','uncommon','common'];
                const sorted = Object.entries(gatherSummary.drops).sort((a, b) => rarityOrder.indexOf(a[1].rarity) - rarityOrder.indexOf(b[1].rarity));
                return (
                  <>
                    <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />
                    <div className="w-full grid grid-cols-2 gap-x-3 gap-y-1">
                      <div className="col-span-2 text-[12px] font-bold uppercase tracking-widest" style={{ color: '#8aa8c0' }}>Items collected</div>
                      {sorted.map(([key, d]) => (
                        <div key={key} className="flex items-center justify-between">
                          <span className="text-[12px] font-bold truncate" style={{ color: d.color }}>{d.emoji} {d.label}</span>
                          <span className="text-[12px] font-black tabular-nums ml-1 flex-shrink-0" style={{ color: d.color }}>×{fmtGather(d.qty)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}

              <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />

              {/* Countdown + dismiss */}
              <div className="w-full flex items-center gap-2.5">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="gather-summary-countdown h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${nInfo.color}, ${nInfo.color}77)` }} />
                </div>
                <button
                  onClick={() => setGatherSummary(null)}
                  className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider active:scale-95 transition-all"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)', color: '#e2e8f0' }}
                >
                  ⚔ Resume
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Enemy header (compact) ── */}
      <div
        className="flex-shrink-0 px-3 pt-2 pb-1.5 border-b"
        style={{ background: 'rgba(13,17,23,0.82)', borderColor: 'rgba(255,255,255,0.07)' }}
      >
        {/* Name + badges row */}
        <div className="flex items-center gap-1.5 flex-wrap mb-1">
          <span className="text-[17px] font-bold leading-tight" style={{ color: rarity ? rarity.glowColor : '#e2e8f0' }}>
            {enemy.name}
          </span>
          <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded tabular-nums"
            style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.18)' }}>
            Lv.{enemy.level}
          </span>
          <span className="text-[12px] capitalize px-1.5 py-0.5 rounded"
            style={{ background: G.rowBg, color: G.boneDim, border: G.rowBdr }}>
            {enemy.category}
          </span>
          {(() => {
            const mult = (enemy.rewardMult ?? 1) * (ENEMY_REWARD_BONUS[enemy.name]?.mult ?? 1);
            const xpMin = Math.round((10 + enemy.level * 5) * 0.5 * mult);
            const xpMax = Math.round((10 + enemy.level * 5 + 5) * 0.5 * mult);
            const gpMin = Math.round((5 + enemy.level * 3) * 0.325 * mult);
            const gpMax = Math.round((5 + enemy.level * 3 + 8) * 0.325 * mult);
            return (<>
              <span className="text-[13px] px-1.5 py-0.5 rounded tabular-nums"
                style={{ background: 'rgba(139,92,246,0.12)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.2)' }}
                title="Base XP reward range (before your bonuses)">
                ✨ {xpMin}–{xpMax} XP
              </span>
              <span className="text-[13px] px-1.5 py-0.5 rounded tabular-nums"
                style={{ background: 'rgba(234,179,8,0.1)', color: '#fbbf24', border: '1px solid rgba(234,179,8,0.22)' }}
                title="Base gold reward range (before your bonuses)">
                💰 {gpMin}–{gpMax} GP
              </span>
            </>);
          })()}
          {rarity && (
            <span className={`text-[13px] font-bold uppercase px-1.5 py-0.5 rounded border ${rarity.bgColor} ${rarity.textColor} ${rarity.borderColor}`}>
              {rarity.emoji} {rarity.name}
            </span>
          )}
          {enemy.isBoss && (
            <span className="text-[13px] font-bold uppercase px-1.5 py-0.5 rounded border"
              style={{ background: 'rgba(127,29,29,0.6)', color: '#fca5a5', borderColor: 'rgba(239,68,68,0.5)' }}>
              {enemy.bossLabel}
            </span>
          )}
          {/* Kill count + hunter lock button */}
          <div className="flex items-center gap-1.5 ml-auto flex-shrink-0">
            {kills > 0 && (
              <span className="text-[14px] font-black tabular-nums" style={{ color: '#cbd5e1' }}>
                💀 <span style={{ color: '#e2e8f0' }}>{fmtN(kills)}</span>
              </span>
            )}
            {killBonus > 0 && (
              <span
                className="text-[12px] font-black tabular-nums px-1 py-0.5 rounded"
                style={{
                  color: '#39ff14',
                  background: 'rgba(57,255,20,0.10)',
                  border: '1px solid rgba(57,255,20,0.35)',
                  textShadow: '0 0 6px rgba(57,255,20,0.7)',
                }}
                title={`Hunter bonus: +${killBonus} levels from ${fmtN(kills)} kills`}
              >
                +{killBonus} Lv
              </span>
            )}
            <button
              title={isHuntLocked ? `Unlock — stop hunting ${enemy.name}` : `Lock hunt onto ${enemy.name}`}
              onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: isHuntLocked ? null : enemy.name } })}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[12px] font-black transition-all active:scale-95"
              style={isHuntLocked ? {
                background: 'rgba(57,255,20,0.13)',
                border: '1px solid rgba(57,255,20,0.5)',
                color: '#39ff14',
                textShadow: '0 0 6px rgba(57,255,20,0.8)',
                boxShadow: '0 0 6px rgba(57,255,20,0.2)',
              } : {
                background: 'rgba(74,98,120,0.15)',
                border: '1px solid rgba(74,98,120,0.4)',
                color: '#8aaac8',
              }}
            >
              {isHuntLocked ? '🔒' : '🔓'} DB
            </button>
          </div>
        </div>

        {/* HP bar row */}
        <div className="flex items-center gap-2">
          {bonus && bonus.mult > 1 && (
            <span className={`text-[12px] font-bold flex-shrink-0 ${bonus.color}`}>+{bonus.label}</span>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-[12px] mb-0.5" style={{ color: G.boneDim }}>
              <span>HP</span>
              <span className="tabular-nums font-medium" style={{ color: '#e2e8f0' }}>{fmtN(enemy.hp)}/{fmtN(enemy.maxHp)}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>
        </div>

        {/* Berserk timer pill */}
        {zerkActive && (
          <div className="flex justify-center mt-1">
            <span
              className="text-[13px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full animate-pulse"
              style={{
                background: 'rgba(239,68,68,0.18)',
                color: '#f87171',
                border: '1px solid rgba(239,68,68,0.5)',
                textShadow: '0 0 8px rgba(239,68,68,0.6)',
              }}
            >
              ⚡ BERSERK ×4 — {String(Math.floor(zerkSecsLeft / 60)).padStart(2, '0')}:{String(zerkSecsLeft % 60).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>

      {/* ── Active potion buff strip ── */}
      {(() => {
        const now = Date.now();
        const xpActive    = !!(state.combatXpPotionExpiry && state.combatXpPotionExpiry > now);
        const rageActive  = !!(state.combatRagePotionExpiry && state.combatRagePotionExpiry > now);
        const blitzActive = !!(state.combatBlitzPotionExpiry && state.combatBlitzPotionExpiry > now);
        const gPotActive  = (state.gatherPotionTicksLeft ?? 0) > 0;
        const gRageActive = (state.gatherRagePotionTicksLeft ?? 0) > 0;
        const gBlitzActive = (state.gatherBlitzPotionTicksLeft ?? 0) > 0;
        if (!xpActive && !rageActive && !blitzActive && !gPotActive && !gRageActive && !gBlitzActive) return null;
        const fmtSecs = (s: number) => {
          const m = Math.floor(s / 60), r = s % 60;
          return m > 0 ? `${m}m ${String(r).padStart(2,'0')}s` : `${s}s`;
        };
        return (
          <div className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 overflow-x-auto"
            style={{ background: 'rgba(5,8,15,0.88)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <span className="text-[12px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: G.boneDim }}>Buffs</span>
            {xpActive && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: 'rgba(96,165,250,0.12)', border: '1px solid rgba(96,165,250,0.35)' }}>
                <span className="text-[13px]">📘</span>
                <span className="text-[13px] font-black tabular-nums" style={{ color: '#93c5fd' }}>×{state.combatXpPotionMult} XP</span>
                <span className="text-[12px] tabular-nums" style={{ color: '#94afc8' }}>{fmtSecs(xpPotSecsLeft)}</span>
              </div>
            )}
            {rageActive && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.38)' }}>
                <span className="text-[13px]">🔥</span>
                <span className="text-[13px] font-black tabular-nums" style={{ color: '#fca5a5' }}>×{state.combatRagePotionMult?.toFixed(3).replace(/\.?0+$/, '')} ATK</span>
                <span className="text-[12px] tabular-nums" style={{ color: '#94afc8' }}>{fmtSecs(ragePotSecsLeft)}</span>
              </div>
            )}
            {blitzActive && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: 'rgba(251,146,60,0.12)', border: '1px solid rgba(251,146,60,0.38)' }}>
                <span className="text-[13px]">💥</span>
                <span className="text-[13px] font-black tabular-nums" style={{ color: '#fdba74' }}>+{state.combatBlitzPotionHits} hits</span>
                <span className="text-[12px] tabular-nums" style={{ color: '#94afc8' }}>{fmtSecs(blitzPotSecsLeft)}</span>
              </div>
            )}
            {gPotActive && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.35)' }}>
                <span className="text-[13px]">🌿</span>
                <span className="text-[13px] font-black tabular-nums" style={{ color: '#6ee7b7' }}>×{state.gatherPotionMult} G·XP</span>
                <span className="text-[12px] tabular-nums" style={{ color: '#94afc8' }}>{(state.gatherPotionTicksLeft ?? 0).toLocaleString()} left</span>
              </div>
            )}
            {gRageActive && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.35)' }}>
                <span className="text-[13px]">🌱</span>
                <span className="text-[13px] font-black tabular-nums" style={{ color: '#86efac' }}>×{state.gatherRagePotionMult} yield</span>
                <span className="text-[12px] tabular-nums" style={{ color: '#94afc8' }}>{(state.gatherRagePotionTicksLeft ?? 0).toLocaleString()} left</span>
              </div>
            )}
            {gBlitzActive && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: 'rgba(167,139,250,0.12)', border: '1px solid rgba(167,139,250,0.35)' }}>
                <span className="text-[13px]">⚗️</span>
                <span className="text-[13px] font-black tabular-nums" style={{ color: '#c4b5fd' }}>+{state.gatherBlitzPotionRolls} rolls</span>
                <span className="text-[12px] tabular-nums" style={{ color: '#94afc8' }}>{(state.gatherBlitzPotionTicksLeft ?? 0).toLocaleString()} left</span>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── Enemy image + right stats ── */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">

        {/* Button column — left of image */}
        {pitMode ? (
          <div className="flex flex-col gap-1.5 justify-center px-1.5 py-2 flex-shrink-0 border-r"
            style={{ background: 'rgba(13,17,23,0.75)', borderColor: 'rgba(168,85,247,0.2)', width: '108px', minWidth: '108px' }}>

            {/* Wave counter */}
            <div className="flex flex-col items-center gap-0 pt-0.5">
              <span className="text-[12px] uppercase tracking-widest font-black" style={{ color: '#a78bfa' }}>WAVE</span>
              <span className="text-[42px] font-black tabular-nums leading-none" style={{ color: '#e879f9', textShadow: '0 0 18px rgba(232,121,249,0.55)' }}>
                {state.pitWave}
              </span>
            </div>

            <div className="h-px w-full" style={{ background: 'rgba(168,85,247,0.2)' }} />

            {/* Best / Last */}
            <div className="flex flex-col gap-1 px-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] uppercase tracking-wider font-bold" style={{ color: '#fbbf24' }}>BEST</span>
                <span className="text-[15px] font-black tabular-nums" style={{ color: '#fbbf24' }}>
                  {state.pitBestWave > 0 ? state.pitBestWave : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] uppercase tracking-wider font-bold" style={{ color: '#94a3b8' }}>LAST</span>
                <span className="text-[15px] font-black tabular-nums" style={{ color: '#94a3b8' }}>
                  {state.pitRunHistory[0]?.wave ?? '—'}
                </span>
              </div>
            </div>

            <div className="h-px w-full" style={{ background: 'rgba(168,85,247,0.2)' }} />

            {/* Escape button */}
            <button
              onClick={() => dispatch({ type: 'PIT_ESCAPE' })}
              className="py-1.5 px-1 rounded text-[13px] font-black transition-all active:scale-95"
              style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.35)' }}
            >
              🚪 ESCAPE
            </button>

            <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.06)' }} />

            {/* Combat buttons */}
            <button
              onClick={handleAttack}
              disabled={locked || autoAttack || !!activeNode}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: locked || autoAttack || !!activeNode ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.25)',
                color: '#a5b4fc',
                border: '1px solid rgba(99,102,241,0.35)',
              }}
            >
              {locked ? '…' : '⚔ ATK'}
            </button>
            {(() => {
              const sel = state.selectedPotionTier ?? 0;
              const counts = [player.potions, player.midPotions ?? 0, player.largePotions ?? 0, player.superPotions ?? 0];
              const selCount = sel > 0 ? counts[sel - 1] : 0;
              const totalPotions = counts.reduce((a, b) => a + b, 0);
              const hasPotions = sel > 0 ? selCount > 0 : totalPotions > 0;
              const EMOJIS = ['🧪','🧪','🍶','⚗️','🔮'];
              const emoji = EMOJIS[sel] ?? '🧪';
              const displayCount = sel > 0 ? selCount : totalPotions;
              return (
                <button
                  onPointerDown={hasPotions && player.hp < player.maxHp ? startPotionHold : undefined}
                  onPointerUp={stopPotionHold}
                  onPointerLeave={stopPotionHold}
                  disabled={!hasPotions || player.hp >= player.maxHp}
                  className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}
                >
                  {emoji} {fmtN(displayCount)}
                </button>
              );
            })()}
            {(() => {
              const rageOn = rageSecsLeft > 0;
              const rageLvl = state.rageLevel ?? 1;
              const ragePct = (5 + (rageLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
              const mm = String(Math.floor(rageSecsLeft / 60)).padStart(2, '0');
              const ss = String(rageSecsLeft % 60).padStart(2, '0');
              return (
                <button
                  onClick={() => dispatch({ type: 'USE_RAGE' })}
                  disabled={rageOn || exhaustSecsLeft > 0}
                  className="py-1 px-1.5 rounded text-[13px] font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  title={rageOn ? `Rage active — +${ragePct}% ATK` : `Rage Lv.${rageLvl} — +${ragePct}% ATK`}
                  style={{
                    background: rageOn ? 'rgba(239,68,68,0.25)' : 'rgba(239,68,68,0.10)',
                    color: rageOn ? '#f87171' : '#ef4444',
                    border: rageOn ? '1px solid rgba(239,68,68,0.6)' : '1px solid rgba(239,68,68,0.3)',
                    boxShadow: rageOn ? '0 0 8px rgba(239,68,68,0.35)' : 'none',
                  }}
                >
                  {rageOn ? `🔥 ${mm}:${ss}` : '👊 RAGE'}
                </button>
              );
            })()}
            {(() => {
              const ironOn = ironSecsLeft > 0;
              const ironLvl = state.ironskinLevel ?? 1;
              const ironPct = (5 + (ironLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
              const mm2 = String(Math.floor(ironSecsLeft / 60)).padStart(2, '0');
              const ss2 = String(ironSecsLeft % 60).padStart(2, '0');
              return (
                <button
                  onClick={() => dispatch({ type: 'USE_IRONSKIN' })}
                  disabled={ironOn || exhaustSecsLeft > 0}
                  className="py-1 px-1.5 rounded text-[13px] font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  title={ironOn ? `Ironskin active — +${ironPct}% DEF` : `Ironskin Lv.${ironLvl} — +${ironPct}% DEF`}
                  style={{
                    background: ironOn ? 'rgba(59,130,246,0.25)' : 'rgba(59,130,246,0.10)',
                    color: ironOn ? '#93c5fd' : '#3b82f6',
                    border: ironOn ? '1px solid rgba(59,130,246,0.6)' : '1px solid rgba(59,130,246,0.3)',
                    boxShadow: ironOn ? '0 0 8px rgba(59,130,246,0.35)' : 'none',
                  }}
                >
                  {ironOn ? `🔵 ${mm2}:${ss2}` : '🛡 IRON'}
                </button>
              );
            })()}
            {(() => {
              const burstOn = burstSecsLeft > 0;
              const burstLvl = state.burstLevel ?? 1;
              const burstPct = (5 + (burstLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
              const mm3 = String(Math.floor(burstSecsLeft / 60)).padStart(2, '0');
              const ss3 = String(burstSecsLeft % 60).padStart(2, '0');
              return (
                <button
                  onClick={() => dispatch({ type: 'USE_BURST' })}
                  disabled={burstOn || exhaustSecsLeft > 0}
                  className="py-1 px-1.5 rounded text-[13px] font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  title={burstOn ? `Burst active — +${burstPct}% Dodge` : `Burst Lv.${burstLvl} — +${burstPct}% Dodge`}
                  style={{
                    background: burstOn ? 'rgba(34,197,94,0.25)' : 'rgba(34,197,94,0.10)',
                    color: burstOn ? '#86efac' : '#22c55e',
                    border: burstOn ? '1px solid rgba(34,197,94,0.6)' : '1px solid rgba(34,197,94,0.3)',
                    boxShadow: burstOn ? '0 0 8px rgba(34,197,94,0.35)' : 'none',
                  }}
                >
                  {burstOn ? `🟢 ${mm3}:${ss3}` : '⚡ BURST'}
                </button>
              );
            })()}
            <button
              onClick={() => setAutoAttack(a => !a)}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95"
              style={{
                background: autoAttack ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
                color: autoAttack ? '#f59e0b' : '#94afc8',
                border: autoAttack ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {autoAttack ? '⚡ ON' : 'AUTO'}
            </button>
            <button
              onClick={() => setBgMode(b => !b)}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95"
              title={bgMode ? 'BG Mode ON — showing zone landscape, enemy hidden' : 'BG Mode — replace enemy with zone background (reduces flashing)'}
              style={{
                background: bgMode ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.04)',
                color: bgMode ? '#a5b4fc' : '#64748b',
                border: bgMode ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.08)',
                boxShadow: bgMode ? '0 0 8px rgba(99,102,241,0.3)' : 'none',
              }}
            >
              BG
            </button>
            {overflowSecsLeft > 0 && (
              <div className="py-0.5 px-1 rounded text-[12px] font-black text-center animate-pulse"
                style={{ background: 'rgba(250,204,21,0.2)', color: '#fbbf24', border: '1px solid rgba(250,204,21,0.5)' }}>
                💥{Math.floor(overflowSecsLeft/60)}:{String(overflowSecsLeft%60).padStart(2,'0')}
              </div>
            )}
            {exhaustSecsLeft > 0 && overflowSecsLeft === 0 && (
              <div className="py-0.5 px-1 rounded text-[12px] font-bold text-center"
                style={{ background: 'rgba(100,116,139,0.2)', color: '#94a3b8', border: '1px solid rgba(100,116,139,0.3)' }}>
                😴{Math.floor(exhaustSecsLeft/60)}:{String(exhaustSecsLeft%60).padStart(2,'0')}
              </div>
            )}
          </div>
        ) : !playerDead && (
          <div className="flex flex-col gap-1 justify-center px-1.5 py-2 flex-shrink-0 border-r"
            style={{ background: 'rgba(13,17,23,0.7)', borderColor: 'rgba(255,255,255,0.06)', width: '90px', minWidth: '90px' }}>
            <button
              onClick={handleAttack}
              disabled={locked || autoAttack || !!activeNode}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: locked || autoAttack || !!activeNode ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.25)',
                color: '#a5b4fc',
                border: '1px solid rgba(99,102,241,0.35)',
              }}
            >
              {locked ? '…' : '⚔ ATK'}
            </button>
            {(() => {
              const sel = state.selectedPotionTier ?? 0;
              const counts = [player.potions, player.midPotions ?? 0, player.largePotions ?? 0, player.superPotions ?? 0];
              const selCount = sel > 0 ? counts[sel - 1] : 0;
              const totalPotions = counts.reduce((a, b) => a + b, 0);
              const hasPotions = sel > 0 ? selCount > 0 : totalPotions > 0;
              const EMOJIS = ['🧪','🧪','🍶','⚗️','🔮'];
              const emoji = EMOJIS[sel] ?? '🧪';
              const displayCount = sel > 0 ? selCount : totalPotions;
              return (
                <button
                  onPointerDown={hasPotions && player.hp < player.maxHp ? startPotionHold : undefined}
                  onPointerUp={stopPotionHold}
                  onPointerLeave={stopPotionHold}
                  disabled={!hasPotions || player.hp >= player.maxHp}
                  className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}
                >
                  {emoji} {fmtN(displayCount)}
                </button>
              );
            })()}
            {(() => {
              const rageOn = rageSecsLeft > 0;
              const rageLvl = state.rageLevel ?? 1;
              const ragePct = (5 + (rageLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
              const mm = String(Math.floor(rageSecsLeft / 60)).padStart(2, '0');
              const ss = String(rageSecsLeft % 60).padStart(2, '0');
              return (
                <button
                  onClick={() => dispatch({ type: 'USE_RAGE' })}
                  disabled={rageOn || exhaustSecsLeft > 0}
                  className="py-1 px-1.5 rounded text-[13px] font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  title={rageOn ? `Rage active — +${ragePct}% ATK` : `Rage Lv.${rageLvl} — +${ragePct}% ATK`}
                  style={{
                    background: rageOn ? 'rgba(239,68,68,0.25)' : 'rgba(239,68,68,0.10)',
                    color: rageOn ? '#f87171' : '#ef4444',
                    border: rageOn ? '1px solid rgba(239,68,68,0.6)' : '1px solid rgba(239,68,68,0.3)',
                    boxShadow: rageOn ? '0 0 8px rgba(239,68,68,0.35)' : 'none',
                  }}
                >
                  {rageOn ? `🔥 ${mm}:${ss}` : '👊 RAGE'}
                </button>
              );
            })()}
            {(() => {
              const ironOn = ironSecsLeft > 0;
              const ironLvl = state.ironskinLevel ?? 1;
              const ironPct = (5 + (ironLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
              const mm2 = String(Math.floor(ironSecsLeft / 60)).padStart(2, '0');
              const ss2 = String(ironSecsLeft % 60).padStart(2, '0');
              return (
                <button
                  onClick={() => dispatch({ type: 'USE_IRONSKIN' })}
                  disabled={ironOn || exhaustSecsLeft > 0}
                  className="py-1 px-1.5 rounded text-[13px] font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  title={ironOn ? `Ironskin active — +${ironPct}% DEF` : `Ironskin Lv.${ironLvl} — +${ironPct}% DEF`}
                  style={{
                    background: ironOn ? 'rgba(59,130,246,0.25)' : 'rgba(59,130,246,0.10)',
                    color: ironOn ? '#93c5fd' : '#3b82f6',
                    border: ironOn ? '1px solid rgba(59,130,246,0.6)' : '1px solid rgba(59,130,246,0.3)',
                    boxShadow: ironOn ? '0 0 8px rgba(59,130,246,0.35)' : 'none',
                  }}
                >
                  {ironOn ? `🔵 ${mm2}:${ss2}` : '🛡 IRON'}
                </button>
              );
            })()}
            {(() => {
              const burstOn = burstSecsLeft > 0;
              const burstLvl = state.burstLevel ?? 1;
              const burstPct = (5 + (burstLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
              const mm3 = String(Math.floor(burstSecsLeft / 60)).padStart(2, '0');
              const ss3 = String(burstSecsLeft % 60).padStart(2, '0');
              return (
                <button
                  onClick={() => dispatch({ type: 'USE_BURST' })}
                  disabled={burstOn || exhaustSecsLeft > 0}
                  className="py-1 px-1.5 rounded text-[13px] font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  title={burstOn ? `Burst active — +${burstPct}% Dodge` : `Burst Lv.${burstLvl} — +${burstPct}% Dodge`}
                  style={{
                    background: burstOn ? 'rgba(34,197,94,0.25)' : 'rgba(34,197,94,0.10)',
                    color: burstOn ? '#86efac' : '#22c55e',
                    border: burstOn ? '1px solid rgba(34,197,94,0.6)' : '1px solid rgba(34,197,94,0.3)',
                    boxShadow: burstOn ? '0 0 8px rgba(34,197,94,0.35)' : 'none',
                  }}
                >
                  {burstOn ? `🟢 ${mm3}:${ss3}` : '⚡ BURST'}
                </button>
              );
            })()}
            <button
              onClick={() => setAutoAttack(a => !a)}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95"
              style={{
                background: autoAttack ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
                color: autoAttack ? '#f59e0b' : '#94afc8',
                border: autoAttack ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {autoAttack ? '⚡ ON' : 'AUTO'}
            </button>
            <button
              onClick={() => setBgMode(b => !b)}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95"
              title={bgMode ? 'BG Mode ON — showing zone landscape, enemy hidden' : 'BG Mode — replace enemy with zone background (reduces flashing)'}
              style={{
                background: bgMode ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.04)',
                color: bgMode ? '#a5b4fc' : '#64748b',
                border: bgMode ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.08)',
                boxShadow: bgMode ? '0 0 8px rgba(99,102,241,0.3)' : 'none',
              }}
            >
              BG
            </button>
            {overflowSecsLeft > 0 && (
              <div className="py-0.5 px-1 rounded text-[12px] font-black text-center animate-pulse"
                style={{ background: 'rgba(250,204,21,0.2)', color: '#fbbf24', border: '1px solid rgba(250,204,21,0.5)' }}>
                💥{Math.floor(overflowSecsLeft/60)}:{String(overflowSecsLeft%60).padStart(2,'0')}
              </div>
            )}
            {exhaustSecsLeft > 0 && overflowSecsLeft === 0 && (
              <div className="py-0.5 px-1 rounded text-[12px] font-bold text-center"
                style={{ background: 'rgba(100,116,139,0.2)', color: '#94a3b8', border: '1px solid rgba(100,116,139,0.3)' }}>
                😴{Math.floor(exhaustSecsLeft/60)}:{String(exhaustSecsLeft%60).padStart(2,'0')}
              </div>
            )}
          </div>
        )}

        {/* Image */}
        <div className={`relative flex-1 min-w-0${player.maxHp > 0 && player.hp / player.maxHp < 0.4 && !enemyDead ? ' danger-border-blink' : ''}`}>
          {overflowSecsLeft > 0 && (
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full font-black text-[13px] tracking-wider animate-pulse select-none pointer-events-none"
              style={{ background: 'rgba(17,10,5,0.85)', color: '#fbbf24', border: '1px solid rgba(250,204,21,0.7)', boxShadow: '0 0 12px rgba(250,204,21,0.4)' }}>
              💥 OVERFLOW {Math.floor(overflowSecsLeft/60)}:{String(overflowSecsLeft%60).padStart(2,'0')}
            </div>
          )}
          {exhaustSecsLeft > 0 && overflowSecsLeft === 0 && (
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[13px] select-none pointer-events-none"
              style={{ background: 'rgba(15,23,42,0.85)', color: '#94a3b8', border: '1px solid rgba(100,116,139,0.4)' }}>
              😴 EXHAUSTED — Skills locked {Math.floor(exhaustSecsLeft/60)}:{String(exhaustSecsLeft%60).padStart(2,'0')}
            </div>
          )}
          {/* BG mode: show zone landscape instead of enemy (reduces flashing) */}
          {bgMode ? (
            ZONE_BG_IMAGES[zone.zoneId] ? (
              <img
                src={ZONE_BG_IMAGES[zone.zoneId]}
                alt={`Zone ${zone.zoneId + 1} background`}
                className="absolute inset-0 w-full h-full object-cover select-none"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center select-none"
                style={{ background: 'rgba(4,6,12,0.95)' }}>
                <span style={{ fontSize: '11px', color: 'rgba(148,163,184,0.35)', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  No BG art for this zone
                </span>
              </div>
            )
          ) : ENEMY_IMAGES[enemy.name] ? (
            <img
              src={ENEMY_IMAGES[enemy.name]}
              alt={enemy.name}
              className="absolute inset-0 w-full h-full object-contain select-none"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(148,163,184,0.45)', userSelect: 'none' }}>
                🖼 Image Coming Soon
              </span>
              <EnemySprite emoji={enemy.emoji} category={enemy.category} phase={phase} isDead={enemyDead} />
            </div>
          )}
          {showPopups && <FloatingNumbers isPlayer={false} usePortal={false} />}

        </div>

        {/* ── Right-side panel: gather nodes + compact recent drops list ── */}
        {(() => {
          const pendingNodes = (state.fieldNodes ?? []).filter(n => !n.active);
          const showNodes = showCombatNodes && !gatheringActive && pendingNodes.length > 0;

          // Recent combat drops — exclude gathering-node sources, potions, and souls; show last 12 newest-first
          const combatDrops = showCombatDrop
            ? [...(state.dropLog ?? [])]
                .filter(e =>
                  !e.source.includes(' node') &&
                  !e.source.includes('meadow') &&
                  e.emoji !== '🧪' &&
                  e.emoji !== '💀'
                )
                .slice(-12)
                .reverse()
            : [];

          if (!showNodes && combatDrops.length === 0) return null;

          return (
            <div
              className="flex-shrink-0 flex flex-col gap-1.5 py-2 px-1.5"
              style={{ width: '175px', background: 'rgba(6,9,18,0.92)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}
            >
              {/* Gather nodes — up to 3 */}
              {showNodes && pendingNodes.slice(0, 3).map(n => {
                const nInfo = GATHER_NODE_INFO[n.type as 'forest'|'mountain'|'quarry'|'fishing'];
                const tierDef = FIELD_NODE_TIERS[n.tier - 1];
                const secsLeft = Math.max(0, Math.ceil((n.expiresAt - Date.now()) / 1000));
                const mins = Math.floor(secsLeft / 60);
                const secs = secsLeft % 60;
                const timeStr = `${mins}:${String(secs).padStart(2, '0')}`;
                const isUrgent = secsLeft < 60;
                const pct = Math.min(100, Math.max(0, (n.expiresAt - Date.now()) / (10 * 60 * 1000) * 100));
                const accentColor = isUrgent ? '#ef4444' : nInfo.color;
                const glowColor   = isUrgent ? 'rgba(239,68,68,0.4)' : nInfo.glow;
                return (
                  <button
                    key={n.id}
                    onClick={() => dispatch({ type: 'FIELD_NODE_ACTIVATE', payload: { id: n.id } })}
                    className={`relative flex-shrink-0 flex flex-col w-full select-none transition-all active:scale-95${isUrgent ? ' animate-pulse' : ''}`}
                    style={{
                      padding: '6px 7px 5px',
                      background: '#070c1a',
                      border: `1px solid ${accentColor}55`,
                      borderRadius: '8px',
                      boxShadow: `0 0 10px ${glowColor}`,
                      gap: '3px',
                    }}
                  >
                    {/* Dismiss X — top-right corner */}
                    <span
                      role="button"
                      aria-label="Dismiss node"
                      title="Dismiss this node so another may spawn"
                      onClick={e => { e.stopPropagation(); dispatch({ type: 'FIELD_NODE_DISMISS', payload: { id: n.id } }); }}
                      style={{
                        position: 'absolute', top: '3px', right: '4px',
                        fontSize: '10px', fontWeight: 900, lineHeight: 1,
                        color: 'rgba(148,163,184,0.45)',
                        cursor: 'pointer',
                        padding: '2px 3px',
                        borderRadius: '3px',
                        transition: 'color 0.15s, background 0.15s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.12)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(148,163,184,0.45)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                    >
                      ✕
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ fontSize: '17px', lineHeight: 1, flexShrink: 0, filter: `drop-shadow(0 0 6px ${accentColor})` }}>
                        {nInfo.emoji}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: isUrgent ? '#fca5a5' : accentColor, lineHeight: 1 }}>
                          {nInfo.label}
                        </div>
                        <div style={{ fontSize: '10px', fontWeight: 600, color: isUrgent ? '#fca5a5' : tierDef.color, lineHeight: 1, marginTop: '1px' }}>
                          {tierDef.label}
                        </div>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: 900, color: isUrgent ? '#ef4444' : '#e2e8f0', lineHeight: 1, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                        {timeStr}
                      </span>
                    </div>
                    <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em', textAlign: 'center', color: accentColor + '88', textTransform: 'uppercase' }}>
                      tap to gather
                    </div>
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '0 0 8px 8px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: accentColor, transition: 'width 1s linear' }} />
                    </div>
                  </button>
                );
              })}

              {/* Recent drops list */}
              {combatDrops.length > 0 && (
                <div className="flex flex-col flex-1 min-h-0 rounded-lg overflow-hidden"
                  style={{ background: 'rgba(8,12,22,0.7)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  {/* Header */}
                  <div className="flex-shrink-0 px-2 py-1.5"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.3)' }}>
                    <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#4a6278' }}>
                      Recent Drops
                    </span>
                  </div>
                  {/* Scrollable list */}
                  <div className="flex flex-col gap-1 px-1.5 py-1.5 overflow-y-auto" style={{ maxHeight: '240px' }}>
                    <AnimatePresence initial={false}>
                      {combatDrops.map(d => {
                        const rank = RARITY_RANK[d.rarity] ?? 0;
                        const isRare = rank >= 2;
                        const isEpic = rank >= 5;
                        return (
                          <motion.div
                            key={d.id}
                            className="flex items-center gap-1.5 rounded-md flex-shrink-0"
                            style={{
                              padding: '5px 7px 5px 5px',
                              background: isEpic ? `${d.color}14` : isRare ? `${d.color}0a` : 'rgba(255,255,255,0.03)',
                              borderLeft: `3px solid ${d.color}${isEpic ? 'cc' : isRare ? '88' : '44'}`,
                              boxShadow: isEpic ? `0 0 8px ${d.color}22` : 'none',
                            }}
                            initial={{ opacity: 0, x: 16, scale: 0.92 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: -8 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                          >
                            <span style={{ fontSize: '16px', lineHeight: 1, flexShrink: 0, filter: isRare ? `drop-shadow(0 0 5px ${d.color})` : 'none' }}>
                              {d.emoji}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="truncate" style={{ fontSize: '12px', fontWeight: isRare ? 800 : 600, color: isRare ? d.color : '#7a9ab0', lineHeight: 1.2 }}>
                                {d.label}
                              </div>
                              {isRare && (
                                <div style={{ fontSize: '10px', fontWeight: 700, color: d.color + '99', textTransform: 'capitalize', lineHeight: 1 }}>
                                  {d.rarity.replace('_', ' ')}
                                </div>
                              )}
                            </div>
                            {d.qty > 1 && (
                              <span style={{ fontSize: '11px', fontWeight: 800, color: isRare ? d.color : '#4a6278', flexShrink: 0 }}>
                                ×{d.qty}
                              </span>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Stats column — right of image */}
        <div
          className="flex-shrink-0 flex flex-col justify-center gap-3 px-2 py-3"
          style={{ background: 'rgba(13,17,23,0.65)', borderLeft: '1px solid rgba(255,255,255,0.06)', width: '90px', minWidth: '90px' }}
        >
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[13px] uppercase tracking-widest font-bold" style={{ color: '#6ee7b7' }}>HP</span>
            <span className="text-[13px] font-black tabular-nums text-center leading-tight w-full truncate" style={{ color: '#4ade80' }}>{fmtC(enemy.maxHp)}</span>
          </div>
          <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[13px] uppercase tracking-widest font-bold" style={{ color: '#fca5a5' }}>ATK</span>
            <span className="text-[13px] font-black tabular-nums text-center leading-tight w-full truncate" style={{ color: '#f87171' }}>{fmtC(enemy.attack)}</span>
          </div>
          <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[13px] uppercase tracking-widest font-bold" style={{ color: '#93c5fd' }}>DEF</span>
            <span className="text-[13px] font-black tabular-nums text-center leading-tight w-full truncate" style={{ color: '#60a5fa' }}>{fmtC(enemy.defense)}</span>
          </div>
        </div>
      </div>

      {/* ── Weapon / Charge bar ── */}
      <div
        className={`flex-shrink-0 px-3 py-2 border-t ${playerDead ? 'invisible' : ''}`}
        style={{ background: 'rgba(13,17,23,0.9)', borderColor: 'rgba(255,255,255,0.05)' }}
      >

        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <div
            key={chargeKey}
            className={locked ? 'attack-charge-bar' : 'bar-shimmer'}
            style={{
              height: '100%',
              borderRadius: '9999px',
              width: locked ? undefined : '100%',
              background: locked
                ? 'linear-gradient(90deg, #92400e, #f59e0b, #fbbf24)'
                : 'linear-gradient(90deg, #065f46, #10b981, #34d399)',
            }}
          />
        </div>
      </div>

      {showPopups && <FloatingNumbers isPlayer={true} />}
    </div>
  );
}
