import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect } from 'react';
import type { GameState, GameAction, PlayerStats, WeaponTier, ArmorTier, AccessoryTier } from './types';
import { spawnEnemy, WEAPONS, ARMORS, ACCESSORIES, POTION_COST, MAX_POTIONS, POTION_RESTORE, ZONES } from './data';
import { calculateDamage, calculateXpGain, calculateGoldGain, applyLevelUp, xpToNextLevel, getTotalAttack, getTotalDefense } from './engine';

const SAVE_KEY = 'dungeon-quest-save';

function createInitialPlayer(): PlayerStats {
  return {
    name: 'Hero',
    level: 1,
    xp: 0,
    xpToNext: xpToNextLevel(1),
    hp: 30,
    maxHp: 30,
    baseAttack: 5,
    baseDefense: 2,
    gold: 0,
    potions: 1,
    equipment: { weaponTier: 0, armorTier: 0, accessoryTier: 0 },
    totalKills: 0,
  };
}

function createInitialState(): GameState {
  const player = createInitialPlayer();
  const zone = { zoneId: 0, killsInZone: 0 };
  const enemy = spawnEnemy(0, 0);
  return {
    player,
    enemy,
    zone,
    phase: 'idle',
    combatLog: [
      { id: 0, text: 'You enter the Enchanted Forest...', type: 'system' },
      { id: 1, text: `A wild ${enemy.name} (Lv.${enemy.level}) appears!`, type: 'system' },
    ],
    floatingNumbers: [],
    logIdCounter: 2,
    floatIdCounter: 0,
    justLeveledUp: false,
    newLevel: 1,
  };
}

const TRANSIENT_PHASES = new Set(['player-attacking', 'enemy-attacking', 'enemy-dead']);

function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as GameState;
    // Ensure accessoryTier exists on loaded saves (backwards-compat)
    if (!saved.player.equipment.accessoryTier) {
      saved.player.equipment.accessoryTier = 0;
    }
    // Transient combat phases have no pending setTimeout on reload — normalize to idle
    // so controls are never permanently locked after a hard refresh.
    if (TRANSIENT_PHASES.has(saved.phase)) {
      saved.phase = 'idle';
    }
    return saved;
  } catch {
    return null;
  }
}

function saveState(state: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {}
}

function addLog(state: GameState, text: string, type: GameState['combatLog'][number]['type']): GameState {
  const id = state.logIdCounter;
  const entries = [{ id, text, type }, ...state.combatLog].slice(0, 40);
  return { ...state, combatLog: entries, logIdCounter: id + 1 };
}

function addFloat(state: GameState, value: number, isPlayer: boolean, isCrit: boolean): GameState {
  const id = state.floatIdCounter;
  const x = 30 + Math.random() * 40;
  const nums = [...state.floatingNumbers, { id, value, isPlayer, isCrit, x }];
  return { ...state, floatingNumbers: nums, floatIdCounter: id + 1 };
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'PLAYER_ATTACK': {
      const { damage, newEnemyHp, isCrit } = action.payload;
      let s: GameState = { ...state, enemy: { ...state.enemy, hp: newEnemyHp } };
      const critText = isCrit ? ' [CRITICAL!]' : '';
      s = addLog(s, `You strike ${state.enemy.name} for ${damage} damage!${critText}`, 'player-hit');
      s = addFloat(s, damage, false, isCrit);
      s = { ...s, phase: 'player-attacking' };
      return s;
    }
    case 'ENEMY_ATTACK': {
      const { damage, newPlayerHp, isCrit } = action.payload;
      let s: GameState = { ...state, player: { ...state.player, hp: newPlayerHp } };
      const critText = isCrit ? ' [CRITICAL!]' : '';
      s = addLog(s, `${state.enemy.name} hits you for ${damage} damage!${critText}`, 'enemy-hit');
      s = addFloat(s, damage, true, isCrit);
      s = { ...s, phase: 'enemy-attacking' };
      return s;
    }
    case 'ENEMY_DIED': {
      const { xpGain, goldGain } = action.payload;
      let p = { ...state.player };
      p.xp += xpGain;
      p.gold += goldGain;
      p.totalKills += 1;
      let s: GameState = addLog(state, `${state.enemy.name} is defeated! +${xpGain} XP, +${goldGain} gold.`, 'enemy-death');

      const levelResult = applyLevelUp(p);
      p = levelResult.player;
      let justLeveledUp = false;
      let newLevel = state.player.level;

      if (levelResult.leveled) {
        justLeveledUp = true;
        newLevel = levelResult.newLevel;
        s = addLog(s, `LEVEL UP! You reached level ${newLevel}! Stats increased!`, 'level-up');
      }

      return { ...s, player: p, phase: 'enemy-dead', justLeveledUp, newLevel };
    }
    case 'SPAWN_NEXT_ENEMY': {
      const { enemy, advanceZone } = action.payload;
      let zone = { ...state.zone };
      if (advanceZone) {
        zone = { zoneId: zone.zoneId + 1, killsInZone: 0 };
      } else {
        zone = { ...zone, killsInZone: zone.killsInZone + 1 };
      }
      let s: GameState = { ...state, enemy, zone, phase: 'idle', justLeveledUp: false };
      const zoneName = ZONES[zone.zoneId]?.name ?? 'Unknown';
      if (advanceZone) {
        s = addLog(s, `You advance to ${zoneName}!`, 'zone');
      }
      s = addLog(s, `A ${enemy.name} (Lv.${enemy.level}) appears!`, 'system');
      return s;
    }
    case 'PLAYER_DIED': {
      let s: GameState = addLog(state, 'You have been slain... but your legend lives on.', 'player-death');
      s = { ...s, phase: 'player-dead', player: { ...state.player, hp: 0 } };
      return s;
    }
    case 'RESPAWN': {
      // Keep all progression (level, gear, gold, xp) — only restore HP and spawn fresh enemy
      const { enemy } = action.payload;
      const p = { ...state.player, hp: state.player.maxHp };
      let s: GameState = {
        ...state,
        player: p,
        enemy,
        phase: 'idle',
        justLeveledUp: false,
        combatLog: state.combatLog,
      };
      s = addLog(s, 'You rise again, gear intact. The battle continues...', 'system');
      s = addLog(s, `A ${enemy.name} (Lv.${enemy.level}) awaits!`, 'system');
      return s;
    }
    case 'USE_POTION': {
      if (state.player.potions <= 0 || state.player.hp >= state.player.maxHp) return state;
      const heal = Math.min(POTION_RESTORE, state.player.maxHp - state.player.hp);
      const p = { ...state.player, hp: state.player.hp + heal, potions: state.player.potions - 1 };
      let s: GameState = { ...state, player: p };
      s = addLog(s, `You drink a Health Potion and recover ${heal} HP!`, 'heal');
      return s;
    }
    case 'BUY_WEAPON': {
      const { tier, cost } = action.payload;
      if (state.player.gold < cost) return state;
      const p = {
        ...state.player,
        gold: state.player.gold - cost,
        equipment: { ...state.player.equipment, weaponTier: tier as WeaponTier },
      };
      const weapon = WEAPONS[tier];
      let s: GameState = { ...state, player: p };
      s = addLog(s, `Equipped ${weapon.name}!`, 'system');
      return s;
    }
    case 'BUY_ARMOR': {
      const { tier, cost } = action.payload;
      if (state.player.gold < cost) return state;
      const p = {
        ...state.player,
        gold: state.player.gold - cost,
        equipment: { ...state.player.equipment, armorTier: tier as ArmorTier },
      };
      const armor = ARMORS[tier];
      let s: GameState = { ...state, player: p };
      s = addLog(s, `Equipped ${armor.name}!`, 'system');
      return s;
    }
    case 'BUY_ACCESSORY': {
      const { tier, cost } = action.payload;
      if (state.player.gold < cost) return state;
      const accessory = ACCESSORIES[tier];
      // Apply HP bonus (increase maxHp, also heal by that amount)
      const prevAccessory = ACCESSORIES[state.player.equipment.accessoryTier];
      const hpDiff = accessory.hpBonus - prevAccessory.hpBonus;
      const p = {
        ...state.player,
        gold: state.player.gold - cost,
        maxHp: state.player.maxHp + hpDiff,
        hp: Math.min(state.player.maxHp + hpDiff, state.player.hp + hpDiff),
        equipment: { ...state.player.equipment, accessoryTier: tier as AccessoryTier },
      };
      let s: GameState = { ...state, player: p };
      s = addLog(s, `Equipped ${accessory.name}! +${accessory.hpBonus} Max HP.`, 'system');
      return s;
    }
    case 'BUY_POTION': {
      const { cost } = action.payload;
      if (state.player.gold < cost) return state;
      // Shop potions are immediate heals — consumed on purchase
      const heal = Math.min(POTION_RESTORE, state.player.maxHp - state.player.hp);
      const p = {
        ...state.player,
        gold: state.player.gold - cost,
        hp: state.player.hp + heal,
      };
      let s: GameState = { ...state, player: p };
      s = addLog(s, `Drank a Health Potion! Restored ${heal} HP.`, 'heal');
      return s;
    }
    case 'DISMISS_FLOAT': {
      return {
        ...state,
        floatingNumbers: state.floatingNumbers.filter(f => f.id !== action.payload.id),
      };
    }
    case 'SET_PHASE': {
      return { ...state, phase: action.payload };
    }
    case 'RESTART': {
      localStorage.removeItem(SAVE_KEY);
      return createInitialState();
    }
    default:
      return state;
  }
}

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  handleAttack: () => void;
  handlePotion: () => void;
  handleRespawn: () => void;
  locked: boolean;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const saved = loadSave();
  const [state, dispatch] = useReducer(gameReducer, saved ?? createInitialState());
  const lockedRef = useRef(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleAttack = useCallback(() => {
    if (lockedRef.current || state.phase !== 'idle') return;
    lockedRef.current = true;

    const weaponBonus = WEAPONS[state.player.equipment.weaponTier]?.attackBonus ?? 0;
    const armorBonus = ARMORS[state.player.equipment.armorTier]?.defenseBonus ?? 0;
    const totalAttack = getTotalAttack(state.player, weaponBonus);
    const totalDefense = getTotalDefense(state.player, armorBonus);

    const playerHit = calculateDamage(totalAttack, state.enemy.defense);
    const newEnemyHp = Math.max(0, state.enemy.hp - playerHit.damage);

    dispatch({ type: 'PLAYER_ATTACK', payload: { damage: playerHit.damage, newEnemyHp, isCrit: playerHit.isCrit } });

    if (newEnemyHp <= 0) {
      const xpGain = calculateXpGain(state.enemy.level);
      const goldGain = calculateGoldGain(state.enemy.level);
      setTimeout(() => {
        dispatch({ type: 'ENEMY_DIED', payload: { xpGain, goldGain } });
        setTimeout(() => {
          const zoneData = ZONES[state.zone.zoneId];
          const newKillsInZone = state.zone.killsInZone + 1;
          const advanceZone = zoneData && newKillsInZone >= zoneData.killsToAdvance && state.zone.zoneId < ZONES.length - 1;
          const nextZoneId = advanceZone ? state.zone.zoneId + 1 : state.zone.zoneId;
          const nextKillsInZone = advanceZone ? 0 : newKillsInZone;
          const nextEnemy = spawnEnemy(nextZoneId, nextKillsInZone);
          dispatch({ type: 'SPAWN_NEXT_ENEMY', payload: { enemy: nextEnemy, advanceZone: !!advanceZone } });
          lockedRef.current = false;
        }, 1200);
      }, 600);
    } else {
      setTimeout(() => {
        const enemyHit = calculateDamage(state.enemy.attack, totalDefense);
        const newPlayerHp = Math.max(0, state.player.hp - enemyHit.damage);
        dispatch({ type: 'ENEMY_ATTACK', payload: { damage: enemyHit.damage, newPlayerHp, isCrit: enemyHit.isCrit } });
        if (newPlayerHp <= 0) {
          setTimeout(() => {
            dispatch({ type: 'PLAYER_DIED' });
            lockedRef.current = false;
          }, 400);
        } else {
          setTimeout(() => {
            dispatch({ type: 'SET_PHASE', payload: 'idle' });
            lockedRef.current = false;
          }, 700);
        }
      }, 700);
    }
  }, [state]);

  const handlePotion = useCallback(() => {
    if (state.player.potions <= 0 || state.player.hp >= state.player.maxHp) return;
    dispatch({ type: 'USE_POTION' });
  }, [state.player.potions, state.player.hp, state.player.maxHp]);

  const handleRespawn = useCallback(() => {
    // Keep all progression — spawn fresh enemy in current zone
    const enemy = spawnEnemy(state.zone.zoneId, state.zone.killsInZone);
    dispatch({ type: 'RESPAWN', payload: { enemy } });
  }, [state.zone.zoneId, state.zone.killsInZone]);

  const locked = lockedRef.current || state.phase !== 'idle';

  return (
    <GameContext.Provider value={{ state, dispatch, handleAttack, handlePotion, handleRespawn, locked }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
