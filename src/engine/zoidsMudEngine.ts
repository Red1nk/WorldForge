import roomsData from '../data/zoids/rooms.json';
import npcsData from '../data/zoids/npcs.json';
import questsData from '../data/zoids/quests.json';
import zoidsData from '../data/zoids/zoids.json';
import {
  CampaignState,
  DiscoveryEventBadge,
  ZoidsLegacyRank,
  ZoidsPlayerState,
  ZoidsRangeState,
} from '../types/game';

interface ExitSpec {
  to: string;
  label: string;
  requires?: { min_rank?: ZoidsLegacyRank; flags?: string[] };
}

export interface ZoidsRoomSpec {
  room_id: string;
  name: string;
  zone: string;
  act: 1 | 2 | 3 | 4;
  gx: number;
  gy: number;
  description: string;
  exits: Record<string, ExitSpec>;
  entities: { npcs: string[]; enemies: string[] };
  services: string[];
}

interface DialogueNode {
  id: string;
  requires_flags?: string[];
  excludes_flags?: string[];
  min_rank?: ZoidsLegacyRank;
  text: string;
  set_flags?: string[];
  give_credits?: number;
}

export interface ZoidsNpcSpec {
  npc_id: string;
  name: string;
  role: string;
  room_id: string;
  dialogue_nodes: DialogueNode[];
}

export interface ZoidsWeaponSpec {
  id: string;
  name: string;
  range: ZoidsRangeState;
  damage: number;
  en_cost: number;
  accuracy: number;
  weight: number;
}

export interface ZoidsChassisSpec {
  id: string;
  name: string;
  role: string;
  min_rank: ZoidsLegacyRank;
  cost?: number;
  hp: number;
  armor: number;
  speed: number;
  en: number;
  weight_limit: number;
  weapons: ZoidsWeaponSpec[];
}

export interface ZoidsEnemySpec {
  id: string;
  name: string;
  rank: ZoidsLegacyRank;
  hp: number;
  armor: number;
  speed: number;
  en: number;
  preferred_range: ZoidsRangeState;
  weapon_name: string;
  weapon_damage: number;
  credits_reward: number;
  rank_points: number;
  on_defeat_flag?: string;
  salvage_table: { item: string; value: number; chance: number }[];
}

const ROOMS = roomsData.rooms as Record<string, ZoidsRoomSpec>;
const NPCS = npcsData.npcs as Record<string, ZoidsNpcSpec>;
const ACTS = questsData.acts;
const PLAYABLE_ZOIDS = zoidsData.playable_zoids as Record<string, ZoidsChassisSpec>;
const ENEMIES = zoidsData.enemies as Record<string, ZoidsEnemySpec>;

export const ZOIDS_START_ROOM_ID = roomsData.start_room_id;
export const ZOIDS_TOTAL_ROOMS = Object.keys(ROOMS).length;

const RANK_ORDER: ZoidsLegacyRank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
const RANK_THRESHOLDS: { rank: ZoidsLegacyRank; pts: number }[] = [
  { rank: 'F', pts: 0 },
  { rank: 'E', pts: 60 },
  { rank: 'D', pts: 160 },
  { rank: 'C', pts: 320 },
  { rank: 'B', pts: 560 },
  { rank: 'A', pts: 900 },
];

export function rankAtLeast(current: ZoidsLegacyRank, required: ZoidsLegacyRank): boolean {
  return RANK_ORDER.indexOf(current) >= RANK_ORDER.indexOf(required);
}

export function getZoidsRoom(roomId: string): ZoidsRoomSpec {
  return ROOMS[roomId] ?? ROOMS[ZOIDS_START_ROOM_ID];
}

export function getAllZoidsRooms(): ZoidsRoomSpec[] {
  return Object.values(ROOMS);
}

export function getZoidsChassis(zoidId: string): ZoidsChassisSpec {
  return PLAYABLE_ZOIDS[zoidId] ?? PLAYABLE_ZOIDS.command_wolf;
}

export function getAllPlayableZoids(): ZoidsChassisSpec[] {
  return Object.values(PLAYABLE_ZOIDS);
}

export function createInitialZoidsPlayerState(archetypeId: string): ZoidsPlayerState {
  const mappedId =
    archetypeId === 'zd_shadowfox'
      ? 'shadow_fox'
      : archetypeId === 'zd_sniper'
        ? 'gun_sniper'
        : archetypeId === 'zd_liger'
          ? 'command_wolf'
          : 'command_wolf';
  const z = getZoidsChassis(mappedId);
  return {
    act: 1,
    pilot_rank: 'F',
    rank_points: 0,
    debt_remaining: 45000,
    current_room_id: ZOIDS_START_ROOM_ID,
    visited_rooms: [ZOIDS_START_ROOM_ID],
    quest_flags: [],
    active_zoid_id: z.id,
    owned_zoids: ['command_wolf', 'gun_sniper', 'shadow_fox'],
    upgrades: { armor: 0, core: 0, weapons: 0 },
    zoid_hp: z.hp,
    zoid_max_hp: z.hp,
    zoid_en: z.en,
    zoid_max_en: z.en,
    salvage_inventory: {},
    arena_wins: 0,
    bounties_cleared: 0,
    active_battle: null,
  };
}

export function ensureZoidsMudState(campaign: CampaignState): ZoidsPlayerState {
  if (!campaign.zoidsState) {
    throw new Error('Missing zoidsState on zoids campaign');
  }
  if (!campaign.zoidsState.mudState) {
    campaign.zoidsState.mudState = createInitialZoidsPlayerState(campaign.character.archetypeId);
  }
  return campaign.zoidsState.mudState;
}

function checkExitUnlock(
  state: ZoidsPlayerState,
  ex: ExitSpec
): { ok: boolean; reason?: string } {
  if (!ex.requires) return { ok: true };
  if (ex.requires.min_rank && !rankAtLeast(state.pilot_rank, ex.requires.min_rank)) {
    return {
      ok: false,
      reason: `Requires Pilot Rank ${ex.requires.min_rank} (current: Rank ${state.pilot_rank}).`,
    };
  }
  if (ex.requires.flags) {
    for (const fl of ex.requires.flags) {
      if (!state.quest_flags.includes(fl)) {
        const pretty =
          fl === 'debt_paid'
            ? 'Pay off the 45,000 Cr Scrapwater Hangar debt first'
            : fl === 'defeated_raider_boss'
              ? 'Defeat Warlord Vex at Red Fang Raider Camp first'
              : fl === 'defeated_canyon_boss'
                ? 'Defeat the Black Core Geno Saurer Commander in Sunken Canyon first'
                : fl === 'defeated_foundry_boss'
                  ? 'Destroy Black Core’s Geno Breaker at the Nyx Weapons Foundry first'
                  : fl === 'won_semifinals'
                    ? 'Win the Iron Circuit Semifinal Ring (East) first'
                    : fl === 'vault_anomaly_scanned'
                      ? 'Scan the Ancient Zoidian Vault (Key #1) first'
                      : fl === 'imperial_logs_recovered'
                        ? 'Crack the Abandoned Imperial Base Archive (Key #2) first'
                        : `Missing prerequisite: ${fl}`;
        return { ok: false, reason: pretty };
      }
    }
  }
  return { ok: true };
}

export function getResolvedZoidsExits(state: ZoidsPlayerState) {
  const room = getZoidsRoom(state.current_room_id);
  return Object.entries(room.exits).map(([dir, ex]) => {
    const check = checkExitUnlock(state, ex);
    return {
      dir: dir.toUpperCase(),
      rawDir: dir,
      toRoomId: ex.to,
      label: ex.label,
      locked: !check.ok,
      lockReason: check.reason,
    };
  });
}

export function formatZoidsRoom(state: ZoidsPlayerState): string {
  const room = getZoidsRoom(state.current_room_id);
  const exits = getResolvedZoidsExits(state);
  const exitsLine = exits
    .map((e) => `(${e.dir}) ${e.label}${e.locked ? ' [LOCKED]' : ''}`)
    .join(' · ');

  const npcsHere = room.entities.npcs
    .map((id) => NPCS[id])
    .filter(Boolean)
    .map((n) => `• ${n.name} (${n.role}) — type "talk ${n.name}"`);

  const enemiesHere = room.entities.enemies
    .map((id) => ENEMIES[id])
    .filter(Boolean)
    .map((en) => `• [Rank ${en.rank}] ${en.name} (HP ${en.hp}, Armor ${en.armor}) — type "fight ${en.name}"`);

  const servicesLine =
    room.services.length > 0
      ? `[Services: ${room.services
          .map((s) =>
            s === 'repair'
              ? 'repair'
              : s === 'pay_debt'
                ? `pay debt (${state.debt_remaining.toLocaleString()} Cr left)`
                : s === 'sell_salvage'
                  ? 'sell salvage'
                  : s === 'swap_zoid'
                    ? 'swap zoid'
                    : s
          )
          .join(' · ')}]`
      : '';

  const parts = [
    `${room.name}  [${room.zone} · Act ${state.act} · Rank ${state.pilot_rank}]`,
    room.description,
    `[Exits: ${exitsLine}]`,
  ];
  if (servicesLine) parts.push(servicesLine);
  if (npcsHere.length) parts.push(`NPCs Present:\n${npcsHere.join('\n')}`);
  if (enemiesHere.length) parts.push(`Hostiles / Opponents:\n${enemiesHere.join('\n')}`);

  return parts.join('\n\n');
}

export function getZoidsSuggestions(state: ZoidsPlayerState): string[] {
  if (state.active_battle) {
    const z = getZoidsChassis(state.active_zoid_id);
    return [
      ...z.weapons.map((w) => `fire ${w.name}`),
      state.active_battle.range === 'Close' ? 'retreat' : 'advance',
    ].slice(0, 4);
  }
  const room = getZoidsRoom(state.current_room_id);
  const sugs: string[] = [];
  if (room.entities.npcs.length > 0) {
    const npc = NPCS[room.entities.npcs[0]];
    if (npc) sugs.push(`talk ${npc.name}`);
  }
  if (room.entities.enemies.length > 0) {
    const en = ENEMIES[room.entities.enemies[0]];
    if (en) sugs.push(`fight ${en.name}`);
  }
  if (room.services.includes('pay_debt') && state.debt_remaining > 0) {
    sugs.push('pay debt');
  }
  if (room.services.includes('sell_salvage') && Object.keys(state.salvage_inventory).length > 0) {
    sugs.push('sell salvage');
  }
  if (room.services.includes('repair') && (state.zoid_hp < state.zoid_max_hp || state.zoid_en < state.zoid_max_en)) {
    sugs.push('repair');
  }
  sugs.push('quests');
  sugs.push('look');
  return sugs.slice(0, 4);
}

function recalcRankAndAct(state: ZoidsPlayerState, badges: DiscoveryEventBadge[]): string[] {
  const notes: string[] = [];
  if (state.quest_flags.includes('defeated_bio_weapon') && state.pilot_rank !== 'S') {
    state.pilot_rank = 'S';
    notes.push('PROMOTED TO PILOT RANK S (IRON CIRCUIT CHAMPION)!');
    badges.push({ type: 'level_up', label: 'Pilot Rank S!' });
  } else {
    for (let i = RANK_THRESHOLDS.length - 1; i >= 0; i--) {
      const t = RANK_THRESHOLDS[i];
      if (state.rank_points >= t.pts && !rankAtLeast(state.pilot_rank, t.rank)) {
        state.pilot_rank = t.rank;
        notes.push(`PROMOTED TO PILOT RANK ${t.rank}!`);
        badges.push({ type: 'level_up', label: `Pilot Rank ${t.rank}` });
        break;
      }
    }
  }

  if (state.act === 1 && state.quest_flags.includes('debt_paid') && state.quest_flags.includes('defeated_raider_boss') && rankAtLeast(state.pilot_rank, 'C')) {
    state.act = 2;
    if (!state.quest_flags.includes('unlocked_canyon')) state.quest_flags.push('unlocked_canyon');
    notes.push('ACT II UNLOCKED: Sunken Canyon & Europa Ruins are now open north of Scrapwater Central Plaza!');
    badges.push({ type: 'quest', label: 'Act II Unlocked!' });
  }
  if (state.act === 2 && state.quest_flags.includes('defeated_canyon_boss') && rankAtLeast(state.pilot_rank, 'B')) {
    state.act = 3;
    notes.push('ACT III UNLOCKED: New Helic City & Dark Continent Nyx are now open east of Sunken Canyon Rim!');
    badges.push({ type: 'quest', label: 'Act III Unlocked!' });
  }
  if (state.act === 3 && state.quest_flags.includes('defeated_foundry_boss') && rankAtLeast(state.pilot_rank, 'A')) {
    state.act = 4;
    notes.push('ACT IV UNLOCKED: Iron Circuit Stadium Concourse is now open south of New Helic Plaza!');
    badges.push({ type: 'quest', label: 'Act IV Unlocked!' });
  }
  return notes;
}

function syncLegacyZoidsHud(campaign: CampaignState, state: ZoidsPlayerState) {
  const z = getZoidsChassis(state.active_zoid_id);
  if (campaign.zoidsState) {
    campaign.zoidsState.zoidName = z.name;
    campaign.zoidsState.arenaWins = state.arena_wins;
    campaign.zoidsState.totalWins = state.arena_wins + state.bounties_cleared;
    campaign.zoidsState.pilotPoints = state.rank_points;
    campaign.zoidsState.commissionRank =
      state.pilot_rank === 'S'
        ? 'S'
        : state.pilot_rank === 'A'
          ? 'A'
          : state.pilot_rank === 'B'
            ? 'B'
            : 'C';
  }
  campaign.character.vitality = state.zoid_hp;
  campaign.character.maxVitality = state.zoid_max_hp;
  campaign.character.energy = state.zoid_en;
  campaign.character.maxEnergy = state.zoid_max_en;
}

export interface ZoidsFlavorPayload {
  player_zoid: string;
  action: string;
  damage: number;
  enemy_name: string;
  enemy_hp: number;
  enemy_max_hp: number;
  range: ZoidsRangeState;
  enemy_counter_damage: number;
  outcome: 'hit' | 'miss' | 'victory' | 'defeat' | 'maneuver';
}

export interface ZoidsDeterministicResult {
  narrative: string;
  badges: DiscoveryEventBadge[];
  suggestedActions: string[];
  flavorPayload?: ZoidsFlavorPayload;
}

function rangeStepDistance(a: ZoidsRangeState, b: ZoidsRangeState): number {
  const idx = { Close: 0, Mid: 1, Long: 2 };
  return Math.abs(idx[a] - idx[b]);
}

export function executeZoidsDeterministicCommand(
  campaign: CampaignState,
  input: string
): ZoidsDeterministicResult {
  const state = ensureZoidsMudState(campaign);
  const room = getZoidsRoom(state.current_room_id);
  const zoid = getZoidsChassis(state.active_zoid_id);
  const badges: DiscoveryEventBadge[] = [];
  const raw = input.trim();
  const lower = raw.toLowerCase();

  // ======================== ACTIVE COMBAT STATE MACHINE ========================
  if (state.active_battle) {
    const b = state.active_battle;
    const enemy = ENEMIES[b.enemyId];

    if (/^(flee|run|disengage|retreat out)$/.test(lower)) {
      state.active_battle = null;
      syncLegacyZoidsHud(campaign, state);
      return {
        narrative: `You kick your ${zoid.name}'s boosters into reverse and disengage from ${b.enemyName}.\n\n${formatZoidsRoom(state)}`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }

    let actionLabel = '';
    let damageDealt = 0;
    let outcome: ZoidsFlavorPayload['outcome'] = 'maneuver';
    let defending = false;
    const combatLines: string[] = [];

    if (/^(advance|close|charge|move closer)$/.test(lower)) {
      b.range = b.range === 'Long' ? 'Mid' : 'Close';
      state.zoid_en = Math.min(state.zoid_max_en, state.zoid_en + 10);
      actionLabel = `advance to ${b.range} range`;
      combatLines.push(`You surge forward in your ${zoid.name} -> Range is now **${b.range}** (+10 EN).`);
    } else if (/^(retreat|back|open range|fall back)$/.test(lower)) {
      b.range = b.range === 'Close' ? 'Mid' : 'Long';
      state.zoid_en = Math.min(state.zoid_max_en, state.zoid_en + 10);
      actionLabel = `pull back to ${b.range} range`;
      combatLines.push(`You reverse thrusters in your ${zoid.name} -> Range is now **${b.range}** (+10 EN).`);
    } else if (/^(defend|brace|guard|recharge)$/.test(lower)) {
      defending = true;
      state.zoid_en = Math.min(state.zoid_max_en, state.zoid_en + 24);
      actionLabel = 'brace armor and recharge core';
      combatLines.push(`You angle your ${zoid.name}'s armor and cycle the Core (+24 EN, incoming damage halved).`);
    } else {
      // Weapon fire: match weapon name or default to best weapon for current range
      const q = lower.replace(/^(fire|shoot|use|attack|strike)\s*/, '').trim();
      const weapon =
        zoid.weapons.find((w) => q && (w.name.toLowerCase().includes(q) || w.id.includes(q))) ??
        zoid.weapons.find((w) => w.range === b.range) ??
        zoid.weapons[0];

      if (state.zoid_en < weapon.en_cost) {
        return {
          narrative: `Insufficient EN for **${weapon.name}** (needs ${weapon.en_cost} EN, current: ${state.zoid_en}/${state.zoid_max_en} EN). Use **defend** to recharge +24 EN or fire a lower-EN weapon.`,
          badges,
          suggestedActions: ['defend', ...zoid.weapons.filter((w) => w.en_cost <= state.zoid_en).map((w) => `fire ${w.name}`)].slice(0, 4),
        };
      }

      state.zoid_en -= weapon.en_cost;
      actionLabel = `fire ${weapon.name}`;
      const dist = rangeStepDistance(weapon.range, b.range);
      const rangeMult = dist === 0 ? 1.15 : dist === 1 ? 0.9 : 0.65;
      const hitChance = Math.min(98, Math.max(45, weapon.accuracy + (dist === 0 ? 8 : dist === 2 ? -15 : 0) + (zoid.speed - b.enemySpeed) * 0.5));
      const rollPct = ((b.round * 37 + state.zoid_en * 13 + b.enemyHp * 7) % 100);
      const hit = rollPct < hitChance;

      if (hit) {
        const upgWep = (state.upgrades?.weapons ?? 0) * 6;
        damageDealt = Math.max(6, Math.round((weapon.damage + upgWep) * rangeMult - b.enemyArmor * 0.55));
        b.enemyHp = Math.max(0, b.enemyHp - damageDealt);
        outcome = b.enemyHp === 0 ? 'victory' : 'hit';
        combatLines.push(
          `[Round ${b.round} · ${b.range} Range] **${zoid.name}** fires **${weapon.name}** (-${weapon.en_cost} EN) -> **${damageDealt} DMG**! (${b.enemyName} HP: ${b.enemyHp}/${b.enemyMaxHp})`
        );
      } else {
        outcome = 'miss';
        combatLines.push(
          `[Round ${b.round} · ${b.range} Range] **${zoid.name}** fires **${weapon.name}** (-${weapon.en_cost} EN) -> **MISSED!** (${b.enemyName} evaded at ${b.range} range)`
        );
      }
    }

    // Check enemy defeat
    if (b.enemyHp <= 0) {
      state.active_battle = null;
      campaign.character.currency += enemy.credits_reward;
      state.rank_points += enemy.rank_points;
      if (room.services.includes('arena')) state.arena_wins += 1;
      if (room.services.includes('bounty')) state.bounties_cleared += 1;

      if (enemy.on_defeat_flag && !state.quest_flags.includes(enemy.on_defeat_flag)) {
        state.quest_flags.push(enemy.on_defeat_flag);
        badges.push({ type: 'quest', label: `Milestone: ${enemy.on_defeat_flag}` });
      }

      const drops: string[] = [];
      for (const s of enemy.salvage_table) {
        const cur = state.salvage_inventory[s.item] ?? { count: 0, unit_value: s.value };
        cur.count += 1;
        state.salvage_inventory[s.item] = cur;
        drops.push(`${s.item} (${s.value.toLocaleString()} Cr)`);
        badges.push({ type: 'item', label: `Salvage: ${s.item}` });
      }

      const promoNotes = recalcRankAndAct(state, badges);
      syncLegacyZoidsHud(campaign, state);

      combatLines.push(
        `\n**VICTORY!** ${enemy.name} collapses in a plume of vented steam!\n` +
          `• Rewards: **+${enemy.credits_reward.toLocaleString()} Credits**, **+${enemy.rank_points} Rank Pts** (Rank ${state.pilot_rank})\n` +
          `• Salvage Recovered: ${drops.join(', ')}` +
          (promoNotes.length ? `\n• **${promoNotes.join(' | ')}**` : '')
      );

      return {
        narrative: combatLines.join('\n'),
        badges,
        suggestedActions: getZoidsSuggestions(state),
        flavorPayload: {
          player_zoid: zoid.name,
          action: actionLabel,
          damage: damageDealt,
          enemy_name: enemy.name,
          enemy_hp: 0,
          enemy_max_hp: b.enemyMaxHp,
          range: b.range,
          enemy_counter_damage: 0,
          outcome: 'victory',
        },
      };
    }

    // Enemy deterministic counter-turn
    const enemyDist = rangeStepDistance(b.enemyPreferredRange, b.range);
    const enemyMult = enemyDist === 0 ? 1.1 : enemyDist === 1 ? 0.9 : 0.7;
    const upgArm = (state.upgrades?.armor ?? 0) * 3;
    let enemyDmg = Math.max(4, Math.round(b.enemyWeaponDamage * enemyMult - (zoid.armor + upgArm) * 0.55));
    if (defending) enemyDmg = Math.max(2, Math.round(enemyDmg * 0.5));
    state.zoid_hp = Math.max(0, state.zoid_hp - enemyDmg);
    b.round += 1;

    combatLines.push(
      `• **${b.enemyName}** counters with **${b.enemyWeaponName}** -> **-${enemyDmg} HP** (Your ${zoid.name}: HP ${state.zoid_hp}/${state.zoid_max_hp}, EN ${state.zoid_en}/${state.zoid_max_en})`
    );

    if (state.zoid_hp <= 0) {
      state.active_battle = null;
      state.current_room_id = ZOIDS_START_ROOM_ID;
      state.zoid_hp = Math.round(state.zoid_max_hp * 0.5);
      state.zoid_en = Math.round(state.zoid_max_en * 0.5);
      syncLegacyZoidsHud(campaign, state);
      combatLines.push(
        `\n**SYSTEM SHUTDOWN!** Recovery haulers tow your ${zoid.name} back to **Scrapwater Hangar — Bay 4** (50% HP/EN restored). Use **repair** before heading back out.`
      );
      return {
        narrative: combatLines.join('\n'),
        badges,
        suggestedActions: ['repair', 'look', 'quests'],
        flavorPayload: {
          player_zoid: zoid.name,
          action: actionLabel,
          damage: damageDealt,
          enemy_name: b.enemyName,
          enemy_hp: b.enemyHp,
          enemy_max_hp: b.enemyMaxHp,
          range: b.range,
          enemy_counter_damage: enemyDmg,
          outcome: 'defeat',
        },
      };
    }

    syncLegacyZoidsHud(campaign, state);
    return {
      narrative: combatLines.join('\n'),
      badges,
      suggestedActions: getZoidsSuggestions(state),
      flavorPayload: {
        player_zoid: zoid.name,
        action: actionLabel,
        damage: damageDealt,
        enemy_name: b.enemyName,
        enemy_hp: b.enemyHp,
        enemy_max_hp: b.enemyMaxHp,
        range: b.range,
        enemy_counter_damage: enemyDmg,
        outcome,
      },
    };
  }

  // ======================== EXPLORATION & STATE MACHINE ========================

  // 1. Directional movement (exact button "(N) Label" or n/s/e/w/enter/out)
  const dirAliases: Record<string, string> = {
    n: 'n', north: 'n', s: 's', south: 's', e: 'e', east: 'e', w: 'w', west: 'w',
    enter: 'enter', in: 'enter', out: 'out', leave: 'out', exit: 'out',
  };
  let requestedDir: string | null = null;
  const btnMatch = raw.match(/^\(([A-Z]+)\)\s+/);
  if (btnMatch) {
    requestedDir = btnMatch[1].toLowerCase();
  } else {
    const stripped = lower.replace(/^(go|walk|move|head|step|travel)\s+/, '').trim();
    if (dirAliases[lower]) requestedDir = dirAliases[lower];
    else if (dirAliases[stripped]) requestedDir = dirAliases[stripped];
    else {
      const byLabel = Object.entries(room.exits).find(([, ex]) =>
        stripped.length >= 4 && ex.label.toLowerCase().includes(stripped)
      );
      if (byLabel) requestedDir = byLabel[0];
    }
  }

  if (requestedDir && room.exits[requestedDir]) {
    const ex = room.exits[requestedDir];
    const check = checkExitUnlock(state, ex);
    if (!check.ok) {
      return {
        narrative: `**ACCESS LOCKED (${requestedDir.toUpperCase()} → ${ex.label}):** ${check.reason}`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    state.current_room_id = ex.to;
    if (!state.visited_rooms.includes(ex.to)) {
      state.visited_rooms.push(ex.to);
      badges.push({ type: 'location', label: `Explored: ${ex.label}` });
    }
    const nextRoom = getZoidsRoom(ex.to);
    const curLoc = campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];
    if (curLoc) {
      curLoc.name = nextRoom.name;
      curLoc.region = nextRoom.zone;
      curLoc.description = nextRoom.description;
    }
    syncLegacyZoidsHud(campaign, state);
    return {
      narrative: formatZoidsRoom(state),
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 2. Look / Exits
  if (/^(l|look|room|exits)$/.test(lower)) {
    return {
      narrative: formatZoidsRoom(state),
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 3. Quests / Status / Player State summary
  if (/^(quests|quest|status|flags|debt|rank)$/.test(lower)) {
    const actObj = ACTS.find((a) => a.act === state.act) ?? ACTS[0];
    const milestones = actObj.milestones
      .map((m) => `${state.quest_flags.includes(m.flag) ? '✓' : '○'} ${m.label}`)
      .join('\n');
    const salvageList =
      Object.entries(state.salvage_inventory)
        .map(([k, v]) => `${k} x${v.count} (${(v.count * v.unit_value).toLocaleString()} Cr)`)
        .join(', ') || 'None';
    const totalWeight = zoid.weapons.reduce((s, w) => s + w.weight, 0);
    return {
      narrative:
        `**${actObj.title}**\n${actObj.summary}\n\n${milestones}\n\n` +
        `• Pilot Rank: **${state.pilot_rank}** (${state.rank_points} Pts) · Credits: **${campaign.character.currency.toLocaleString()} Cr** · Hangar Debt: **${state.debt_remaining.toLocaleString()} Cr**\n` +
        `• Active Zoid: **${zoid.name}** — HP ${state.zoid_hp}/${state.zoid_max_hp} | Armor ${zoid.armor} | Speed ${zoid.speed} | EN ${state.zoid_en}/${state.zoid_max_en} | Weight ${totalWeight}/${zoid.weight_limit}t\n` +
        `• Weapons: ${zoid.weapons.map((w) => `${w.name} [${w.range}, ${w.damage} DMG, ${w.en_cost} EN]`).join(' · ')}\n` +
        `• Salvage Cargo: ${salvageList}`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 4. Talk to NPC (strict trigger-based dialogue tree)
  if (/^(talk|speak|ask|greet|inspect terminal|use terminal)/.test(lower) || room.entities.npcs.some((id) => lower.includes(NPCS[id]?.name.toLowerCase() ?? '___'))) {
    const targetNpc =
      room.entities.npcs
        .map((id) => NPCS[id])
        .find((n) => n && lower.includes(n.name.toLowerCase())) ??
      (room.entities.npcs[0] ? NPCS[room.entities.npcs[0]] : undefined);

    if (!targetNpc) {
      return {
        narrative: `There is no one to talk to in ${room.name}.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }

    const node =
      targetNpc.dialogue_nodes.find((dn) => {
        if (dn.requires_flags?.some((f) => !state.quest_flags.includes(f))) return false;
        if (dn.excludes_flags?.some((f) => state.quest_flags.includes(f))) return false;
        if (dn.min_rank && !rankAtLeast(state.pilot_rank, dn.min_rank)) return false;
        return true;
      }) ?? targetNpc.dialogue_nodes[targetNpc.dialogue_nodes.length - 1];

    if (node.set_flags) {
      for (const f of node.set_flags) {
        if (!state.quest_flags.includes(f)) {
          state.quest_flags.push(f);
          badges.push({ type: 'quest', label: `Flag: ${f}` });
        }
      }
    }
    if (node.give_credits) {
      campaign.character.currency += node.give_credits;
      badges.push({ type: 'item', label: `+${node.give_credits.toLocaleString()} Cr` });
    }
    const promoNotes = recalcRankAndAct(state, badges);
    syncLegacyZoidsHud(campaign, state);
    return {
      narrative: `${node.text}${promoNotes.length ? `\n\n**${promoNotes.join('\n')}**` : ''}`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 5. Repair (Scrapwater Hangar / Iron Circuit Concourse)
  if (/^(repair|heal|fix|refuel|rest)$/.test(lower)) {
    if (!room.services.includes('repair')) {
      return {
        narrative: `No repair gantry here. Return to **Scrapwater Hangar — Bay 4** or **Iron Circuit Stadium Concourse** to repair.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    state.zoid_hp = state.zoid_max_hp;
    state.zoid_en = state.zoid_max_en;
    syncLegacyZoidsHud(campaign, state);
    return {
      narrative: `Hangar cranes lock onto your **${zoid.name}**, welding armor plates and topping off the Zoid Core (**HP ${state.zoid_hp}/${state.zoid_max_hp}**, **EN ${state.zoid_en}/${state.zoid_max_en}**).`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 6. Pay Scrapwater Hangar Debt
  if (/^pay(\s+debt)?/.test(lower)) {
    if (!room.services.includes('pay_debt')) {
      return {
        narrative: `You can only settle your hangar tab at **Scrapwater Hangar — Bay 4**.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    if (state.debt_remaining <= 0) {
      return {
        narrative: `Your Scrapwater Hangar debt is already paid in full (0 Cr remaining).`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    const numMatch = lower.match(/\d+/);
    const requested = numMatch ? parseInt(numMatch[0], 10) : campaign.character.currency;
    const payAmt = Math.min(state.debt_remaining, campaign.character.currency, requested);
    if (payAmt <= 0) {
      return {
        narrative: `You have 0 Credits right now. Win Iron Pit arena matches (NE) or Ash Flats bounties (NW), or sell salvage at the Market (E).`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    campaign.character.currency -= payAmt;
    state.debt_remaining -= payAmt;
    let extra = '';
    if (state.debt_remaining === 0) {
      if (!state.quest_flags.includes('debt_paid')) state.quest_flags.push('debt_paid');
      badges.push({ type: 'quest', label: 'Scrapwater Debt Paid!' });
      const promo = recalcRankAndAct(state, badges);
      extra = `\n\n**DEBT CLEARED!** Your Scrapwater Hangar ledger hits 0 Credits.${
        promo.length
          ? `\n**${promo.join('\n')}**`
          : rankAtLeast(state.pilot_rank, 'C')
            ? ''
            : `\nReach **Pilot Rank C** (current: Rank ${state.pilot_rank}) to unlock Sunken Canyon north of Central Plaza.`
      }`;
    }
    syncLegacyZoidsHud(campaign, state);
    return {
      narrative: `You transfer **${payAmt.toLocaleString()} Credits** to the Scrapwater Hangar ledger. Debt remaining: **${state.debt_remaining.toLocaleString()} Cr** (Wallet: ${campaign.character.currency.toLocaleString()} Cr).${extra}`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 7. Sell Salvage (Scrapwater Market)
  if (/^(sell|sell salvage|salvage)/.test(lower)) {
    if (!room.services.includes('sell_salvage')) {
      return {
        narrative: `Take your salvage cargo to **Voss** at **Scrapwater Salvage Market** (East of Hangar) to sell it.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    const entries = Object.entries(state.salvage_inventory);
    if (entries.length === 0) {
      return {
        narrative: `Your salvage cargo bay is empty. Defeat arena opponents or raiders to collect salvage drops.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    let total = 0;
    const soldLines: string[] = [];
    for (const [name, info] of entries) {
      const sub = info.count * info.unit_value;
      total += sub;
      soldLines.push(`• ${name} x${info.count} -> ${sub.toLocaleString()} Cr`);
    }
    state.salvage_inventory = {};
    campaign.character.currency += total;
    badges.push({ type: 'item', label: `+${total.toLocaleString()} Cr` });
    syncLegacyZoidsHud(campaign, state);
    return {
      narrative: `Voss weighs your battlefield salvage and wires **+${total.toLocaleString()} Credits**:\n\n${soldLines.join('\n')}\n\nWallet: **${campaign.character.currency.toLocaleString()} Cr**.`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 8. Upgrade Shop & Zoid Chassis Dealer (Scrapwater Market / Republic Outfitter)
  if (/^(upgrades|upgrade)/.test(lower)) {
    if (!room.services.includes('upgrade_shop')) {
      return {
        narrative: `Visit **Scrapwater Salvage Market** or **Republic Elite Outfitter** to install Zoid upgrades.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    if (!state.upgrades) state.upgrades = { armor: 0, core: 0, weapons: 0 };
    const armCost = (state.upgrades.armor + 1) * 4500;
    const coreCost = (state.upgrades.core + 1) * 4000;
    const wepCost = (state.upgrades.weapons + 1) * 5000;

    if (lower === 'upgrades' || lower === 'upgrade') {
      return {
        narrative:
          `**Zoid Upgrade Bay** (Wallet: ${campaign.character.currency.toLocaleString()} Cr)\n\n` +
          `• **Armor Plating** (Lv.${state.upgrades.armor}/5 -> +3 Armor, +20 Max HP) — ${state.upgrades.armor >= 5 ? 'MAXED' : `${armCost.toLocaleString()} Cr (type "upgrade armor")`}\n` +
          `• **Core Capacitor** (Lv.${state.upgrades.core}/5 -> +15 Max EN) — ${state.upgrades.core >= 5 ? 'MAXED' : `${coreCost.toLocaleString()} Cr (type "upgrade core")`}\n` +
          `• **Weapon Calibration** (Lv.${state.upgrades.weapons}/5 -> +6 DMG all hardpoints) — ${state.upgrades.weapons >= 5 ? 'MAXED' : `${wepCost.toLocaleString()} Cr (type "upgrade weapons")`}`,
        badges,
        suggestedActions: ['upgrade armor', 'upgrade core', 'upgrade weapons', 'zoids'],
      };
    }
    const target = lower.includes('arm') ? 'armor' : lower.includes('core') ? 'core' : lower.includes('wep') || lower.includes('weapon') ? 'weapons' : null;
    if (target) {
      if (state.upgrades[target] >= 5) {
        return { narrative: `Your **${target}** upgrade is already at maximum tier (Lv.5/5).`, badges, suggestedActions: getZoidsSuggestions(state) };
      }
      const cost = target === 'armor' ? armCost : target === 'core' ? coreCost : wepCost;
      if (campaign.character.currency < cost) {
        return { narrative: `You need **${cost.toLocaleString()} Cr** for this upgrade (Wallet: ${campaign.character.currency.toLocaleString()} Cr).`, badges, suggestedActions: getZoidsSuggestions(state) };
      }
      campaign.character.currency -= cost;
      state.upgrades[target] += 1;
      state.zoid_max_hp = zoid.hp + state.upgrades.armor * 20;
      state.zoid_hp = state.zoid_max_hp;
      state.zoid_max_en = zoid.en + state.upgrades.core * 15;
      state.zoid_en = state.zoid_max_en;
      syncLegacyZoidsHud(campaign, state);
      badges.push({ type: 'item', label: `Upgraded ${target} Lv.${state.upgrades[target]}` });
      return {
        narrative: `Installed **${target.toUpperCase()} Upgrade Lv.${state.upgrades[target]}/5** for ${cost.toLocaleString()} Cr! (HP ${state.zoid_max_hp}, EN ${state.zoid_max_en}, Wallet: ${campaign.character.currency.toLocaleString()} Cr)`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
  }

  if (/^(zoids|buy zoid)/.test(lower)) {
    if (!room.services.includes('zoid_shop')) {
      return { narrative: `Visit **Scrapwater Salvage Market** or **Republic Elite Outfitter** to browse and buy Zoid chassis.`, badges, suggestedActions: getZoidsSuggestions(state) };
    }
    if (!state.owned_zoids) state.owned_zoids = ['command_wolf', 'gun_sniper', 'shadow_fox'];
    if (lower === 'zoids') {
      const lines = getAllPlayableZoids().map((z) => {
        const owned = state.owned_zoids!.includes(z.id);
        const cost = z.cost ?? 0;
        return `• **${z.name}** [Rank ${z.min_rank}] — HP ${z.hp}, ARM ${z.armor}, SPD ${z.speed}, EN ${z.en} — ${owned ? 'OWNED' : `${cost.toLocaleString()} Cr (type "buy zoid ${z.name}")`}`;
      });
      return {
        narrative: `**Zoid Chassis Dealer** (Rank ${state.pilot_rank} · Wallet: ${campaign.character.currency.toLocaleString()} Cr)\n\n${lines.join('\n')}`,
        badges,
        suggestedActions: ['upgrades', 'sell salvage', 'look'],
      };
    }
    const q = lower.replace(/^buy zoid\s*/, '').trim();
    const match = getAllPlayableZoids().find((z) => z.name.toLowerCase().includes(q) || z.id.includes(q));
    if (!match) return { narrative: `Type "zoids" to see available Zoid chassis.`, badges, suggestedActions: ['zoids'] };
    if (state.owned_zoids.includes(match.id)) return { narrative: `You already own **${match.name}**! Use "swap zoid ${match.name}" in the hangar.`, badges, suggestedActions: ['zoids'] };
    if (!rankAtLeast(state.pilot_rank, match.min_rank)) {
      return { narrative: `**${match.name}** requires **Pilot Rank ${match.min_rank}** (your rank: ${state.pilot_rank}).`, badges, suggestedActions: ['zoids'] };
    }
    const cost = match.cost ?? 0;
    if (campaign.character.currency < cost) {
      return { narrative: `**${match.name}** costs **${cost.toLocaleString()} Cr** (Wallet: ${campaign.character.currency.toLocaleString()} Cr).`, badges, suggestedActions: ['zoids'] };
    }
    campaign.character.currency -= cost;
    state.owned_zoids.push(match.id);
    state.active_zoid_id = match.id;
    state.zoid_max_hp = match.hp + (state.upgrades?.armor ?? 0) * 20;
    state.zoid_hp = state.zoid_max_hp;
    state.zoid_max_en = match.en + (state.upgrades?.core ?? 0) * 15;
    state.zoid_en = state.zoid_max_en;
    syncLegacyZoidsHud(campaign, state);
    badges.push({ type: 'item', label: `Purchased: ${match.name}!` });
    return {
      narrative: `Purchased and deployed **${match.name}** for ${cost.toLocaleString()} Cr! (HP ${state.zoid_max_hp}, ARM ${match.armor + (state.upgrades?.armor ?? 0) * 3}, EN ${state.zoid_max_en})`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 9. Swap Zoid Chassis (Scrapwater Hangar / New Helic / Concourse)
  if (/^swap(\s+zoid)?/.test(lower)) {
    if (!room.services.includes('swap_zoid')) {
      return {
        narrative: `Return to **Scrapwater Hangar — Bay 4**, **New Helic ZBC Plaza**, or **Iron Circuit Concourse** to swap your active Zoid chassis.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    const ownedIds = state.owned_zoids ?? ['command_wolf', 'gun_sniper', 'shadow_fox'];
    const owned = getAllPlayableZoids().filter((z) => ownedIds.includes(z.id));
    const q = lower.replace(/^swap(\s+zoid)?\s*/, '').trim();
    const target =
      (q ? owned.find((z) => z.name.toLowerCase().includes(q) || z.id.includes(q)) : undefined) ??
      owned[(owned.findIndex((z) => z.id === state.active_zoid_id) + 1) % owned.length];

    state.active_zoid_id = target.id;
    state.zoid_max_hp = target.hp + (state.upgrades?.armor ?? 0) * 20;
    state.zoid_hp = state.zoid_max_hp;
    state.zoid_max_en = target.en + (state.upgrades?.core ?? 0) * 15;
    state.zoid_en = state.zoid_max_en;
    syncLegacyZoidsHud(campaign, state);
    return {
      narrative:
        `Gantry swaps your active unit to **${target.name}** (${target.role})!\n` +
        `• Stats: HP ${state.zoid_max_hp} | Armor ${target.armor + (state.upgrades?.armor ?? 0) * 3} | Speed ${target.speed} | EN ${state.zoid_max_en} | Weight Limit ${target.weight_limit}t\n` +
        `• Hardpoints: ${target.weapons.map((w) => `${w.name} [${w.range}, ${w.damage + (state.upgrades?.weapons ?? 0) * 6} DMG]`).join(' · ')}\n` +
        `• Owned Chassis: ${owned.map((u) => u.name).join(', ')}`,
      badges,
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 9. Engage / Fight enemy Zoid in current room
  if (/^(fight|engage|battle|challenge|attack|match|bounty)/.test(lower)) {
    if (room.entities.enemies.length === 0) {
      return {
        narrative: `No hostile Zoids or sanctioned opponents are in ${room.name}. Head to **Iron Pit Arena Floor**, **Ash Flats Badlands**, **Sunken Canyon Floor**, **Black Core Forward Relay**, or **Iron Circuit Finals Ring**.`,
        badges,
        suggestedActions: getZoidsSuggestions(state),
      };
    }
    const q = lower.replace(/^(fight|engage|battle|challenge|attack|match|bounty)\s*/, '').trim();
    const enemyId =
      room.entities.enemies.find((id) => q && ENEMIES[id]?.name.toLowerCase().includes(q)) ??
      room.entities.enemies[0];
    const enemy = ENEMIES[enemyId];

    state.active_battle = {
      enemyId: enemy.id,
      enemyName: enemy.name,
      enemyHp: enemy.hp,
      enemyMaxHp: enemy.hp,
      enemyArmor: enemy.armor,
      enemySpeed: enemy.speed,
      enemyPreferredRange: enemy.preferred_range,
      enemyWeaponName: enemy.weapon_name,
      enemyWeaponDamage: enemy.weapon_damage,
      range: 'Mid',
      round: 1,
    };
    syncLegacyZoidsHud(campaign, state);

    return {
      narrative:
        `**ZOID COMBAT ENGAGED!**\n` +
        `• Your **${zoid.name}** (HP ${state.zoid_hp}/${state.zoid_max_hp}, EN ${state.zoid_en}/${state.zoid_max_en}) locks targets with **[Rank ${enemy.rank}] ${enemy.name}** (HP ${enemy.hp}, Armor ${enemy.armor}, Preferred Range: ${enemy.preferred_range})!\n` +
        `• Starting Distance: **Mid Range**\n` +
        `• Weapons: ${zoid.weapons.map((w) => `${w.name} [${w.range}, ${w.damage} DMG, ${w.en_cost} EN]`).join(' · ')}`,
      badges: [{ type: 'combat', label: `Engaged: ${enemy.name}` }],
      suggestedActions: getZoidsSuggestions(state),
    };
  }

  // 10. Default deterministic help (NEVER invents rooms, NPCs, or quests!)
  return {
    narrative:
      `Unrecognized command "${raw}" in **${room.name}**.\n\n` +
      `Valid deterministic commands: **n / s / e / w / enter / out**, **look**, **quests**, **talk <npc>**, **fight <enemy>**, **repair**, **pay debt**, **sell salvage**, **swap zoid**.`,
    badges,
    suggestedActions: getZoidsSuggestions(state),
  };
}
