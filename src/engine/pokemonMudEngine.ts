import pokedexData from '../data/pokemon/pokedex.json';
import roomsData from '../data/pokemon/rooms.json';
import {
  CampaignState,
  DiscoveryEventBadge,
  PokemonInstance,
  PokemonMudState,
} from '../types/game';

interface DexEntry {
  dex: number;
  name: string;
  types: string[];
  hp: number;
  atk: number;
  def: number;
  spd: number;
  moves: { name: string; type: string; power: number }[];
  evolveTo?: number;
  evolveLv?: number;
}

interface RoomExitSpec {
  to: string;
  label: string;
  requires?: { min_badges?: number; flags?: string[] };
}

interface BossSpec {
  kind: 'gym' | 'rocket' | 'league' | 'red';
  trainerName: string;
  badge?: string;
  flag: string;
  min_badges?: number;
  money: number;
  team: [number, number][]; // [dex, level]
}

export interface PokemonRoomSpec {
  room_id: string;
  name: string;
  region: 'Kanto' | 'Johto';
  gx: number;
  gy: number;
  description: string;
  exits: Record<string, RoomExitSpec>;
  wild: number[];
  wild_lv: [number, number];
  services: string[];
  npc?: { name: string; role: string; text: string };
  boss?: BossSpec;
}

const DEX = pokedexData as unknown as Record<string, DexEntry>;
const ROOMS = roomsData.rooms as unknown as Record<string, PokemonRoomSpec>;

export const POKEMON_START_ROOM_ID = roomsData.start_room_id;
export const POKEMON_TOTAL_ROOMS = Object.keys(ROOMS).length;
export const POKEMON_TOTAL_SPECIES = Object.keys(DEX).length;

// Core Type Effectiveness Chart (attacker -> defender -> multiplier)
const TYPE_CHART: Record<string, Record<string, number>> = {
  Fire: { Grass: 2, Ice: 2, Bug: 2, Steel: 2, Water: 0.5, Rock: 0.5, Fire: 0.5, Dragon: 0.5 },
  Water: { Fire: 2, Ground: 2, Rock: 2, Water: 0.5, Grass: 0.5, Dragon: 0.5 },
  Grass: { Water: 2, Ground: 2, Rock: 2, Fire: 0.5, Grass: 0.5, Poison: 0.5, Flying: 0.5, Bug: 0.5, Dragon: 0.5, Steel: 0.5 },
  Electric: { Water: 2, Flying: 2, Grass: 0.5, Electric: 0.5, Dragon: 0.5, Ground: 0 },
  Ice: { Grass: 2, Ground: 2, Flying: 2, Dragon: 2, Fire: 0.5, Water: 0.5, Ice: 0.5, Steel: 0.5 },
  Fighting: { Normal: 2, Ice: 2, Rock: 2, Dark: 2, Steel: 2, Poison: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Ghost: 0 },
  Poison: { Grass: 2, Poison: 0.5, Ground: 0.5, Rock: 0.5, Ghost: 0.5, Steel: 0 },
  Ground: { Fire: 2, Electric: 2, Poison: 2, Rock: 2, Steel: 2, Grass: 0.5, Bug: 0.5, Flying: 0 },
  Flying: { Grass: 2, Fighting: 2, Bug: 2, Electric: 0.5, Rock: 0.5, Steel: 0.5 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: 0.5, Steel: 0.5, Dark: 0 },
  Bug: { Grass: 2, Psychic: 2, Dark: 2, Fire: 0.5, Fighting: 0.5, Poison: 0.5, Flying: 0.5, Ghost: 0.5, Steel: 0.5 },
  Rock: { Fire: 2, Ice: 2, Flying: 2, Bug: 2, Fighting: 0.5, Ground: 0.5, Steel: 0.5 },
  Ghost: { Psychic: 2, Ghost: 2, Dark: 0.5, Steel: 0.5, Normal: 0 },
  Dragon: { Dragon: 2, Steel: 0.5 },
  Dark: { Psychic: 2, Ghost: 2, Fighting: 0.5, Dark: 0.5, Steel: 0.5 },
  Steel: { Ice: 2, Rock: 2, Fire: 0.5, Water: 0.5, Electric: 0.5, Steel: 0.5 },
  Normal: { Rock: 0.5, Steel: 0.5, Ghost: 0 },
};

function typeEffectiveness(moveType: string, defTypes: string[]): number {
  let mult = 1;
  for (const dt of defTypes) {
    const m = TYPE_CHART[moveType]?.[dt];
    if (m !== undefined) mult *= m;
  }
  return mult;
}

export function buildPokemonInstance(dex: number, level: number): PokemonInstance {
  const sp = DEX[String(dex)] ?? DEX['25'];
  const maxHp = Math.round(((sp.hp * 2) * level) / 100 + level + 12);
  return {
    dex: sp.dex,
    name: sp.name,
    types: [...sp.types],
    level,
    xp: 0,
    hp: maxHp,
    maxHp,
    atk: Math.round(((sp.atk * 2) * level) / 100 + 8),
    def: Math.round(((sp.def * 2) * level) / 100 + 8),
    spd: Math.round(((sp.spd * 2) * level) / 100 + 8),
    moves: sp.moves.map((m) => ({ ...m })),
  };
}

export function getPokemonRoom(roomId: string): PokemonRoomSpec {
  return ROOMS[roomId] ?? ROOMS[POKEMON_START_ROOM_ID];
}

export function getAllPokemonRooms(): PokemonRoomSpec[] {
  return Object.values(ROOMS);
}

export function createInitialPokemonState(): PokemonMudState {
  return {
    region: 'Kanto',
    current_room_id: POKEMON_START_ROOM_ID,
    visited_rooms: [POKEMON_START_ROOM_ID],
    badges: [],
    story_flags: [],
    party: [],
    pc_box: [],
    pokedex_caught: [],
    items: {
      pokeball: 10,
      greatball: 2,
      ultraball: 0,
      potion: 5,
      super_potion: 1,
    },
    active_battle: null,
  };
}

export function ensurePokemonState(campaign: CampaignState): PokemonMudState {
  if (!campaign.pokemonState) {
    campaign.pokemonState = createInitialPokemonState();
  }
  return campaign.pokemonState;
}

function checkPokemonExit(state: PokemonMudState, ex: RoomExitSpec): { ok: boolean; reason?: string } {
  if (!ex.requires) return { ok: true };
  if (ex.requires.min_badges && state.badges.length < ex.requires.min_badges) {
    return { ok: false, reason: `Requires ${ex.requires.min_badges} Badges (you have ${state.badges.length}).` };
  }
  if (ex.requires.flags) {
    for (const fl of ex.requires.flags) {
      if (!state.story_flags.includes(fl)) {
        const pretty =
          fl === 'got_kanto_starter'
            ? 'Visit Professor Oak’s Lab (East) and choose your starter Pokémon first!'
            : fl === 'kanto_champion'
              ? 'Defeat Champion Blue at Indigo Plateau first!'
              : `Missing story milestone: ${fl}`;
        return { ok: false, reason: pretty };
      }
    }
  }
  return { ok: true };
}

export function getResolvedPokemonExits(state: PokemonMudState) {
  const room = getPokemonRoom(state.current_room_id);
  return Object.entries(room.exits).map(([dir, ex]) => {
    const chk = checkPokemonExit(state, ex);
    return {
      dir: dir.toUpperCase(),
      rawDir: dir,
      toRoomId: ex.to,
      label: ex.label,
      locked: !chk.ok,
      lockReason: chk.reason,
    };
  });
}

export function formatPokemonRoom(state: PokemonMudState): string {
  const room = getPokemonRoom(state.current_room_id);
  const exits = getResolvedPokemonExits(state);
  const exitsLine = exits.map((e) => `(${e.dir}) ${e.label}${e.locked ? ' [LOCKED]' : ''}`).join(' · ');

  const parts = [
    `${room.name}  [${room.region} · Badges: ${state.badges.length}/16 · Pokédex: ${state.pokedex_caught.length}/${POKEMON_TOTAL_SPECIES}]`,
    room.description,
    `[Exits: ${exitsLine}]`,
  ];

  if (room.services.length > 0) {
    const svc = room.services
      .map((s) =>
        s === 'heal'
          ? 'heal (Pokémon Center)'
          : s === 'shop'
            ? 'shop (Poké Mart)'
            : s === 'starter_kanto'
              ? 'choose bulbasaur / charmander / squirtle'
              : s === 'starter_johto'
                ? 'choose chikorita / cyndaquil / totodile'
                : s
      )
      .join(' · ');
    parts.push(`[Services: ${svc}]`);
  }

  if (room.npc) {
    parts.push(`• ${room.npc.name} (${room.npc.role}) is here. (type "talk")`);
  }
  if (room.boss) {
    const beaten = state.story_flags.includes(room.boss.flag);
    parts.push(
      `• **${room.boss.trainerName}**${room.boss.badge ? ` [${room.boss.badge}]` : ''} — ${
        beaten ? 'DEFEATED (rematch ready!)' : 'type "challenge" to battle!'
      }`
    );
  }
  if (room.wild.length > 0) {
    const sample = room.wild.slice(0, 5).map((d) => DEX[String(d)]?.name).filter(Boolean).join(', ');
    parts.push(`• Tall Grass / Habitat (Lv.${room.wild_lv[0]}–${room.wild_lv[1]}): ${sample}${room.wild.length > 5 ? ', …' : ''} (type "search")`);
  }

  return parts.join('\n\n');
}

export function getPokemonSuggestions(state: PokemonMudState): string[] {
  if (state.active_battle) {
    const lead = state.party[state.active_battle.activePartyIndex] ?? state.party[0];
    const moves = lead ? lead.moves.map((m) => `attack ${m.name}`) : ['attack Tackle'];
    if (state.active_battle.kind === 'wild') {
      return [...moves.slice(0, 2), 'catch', 'potion'];
    }
    return [...moves.slice(0, 3), 'potion'];
  }
  const room = getPokemonRoom(state.current_room_id);
  const sugs: string[] = [];
  if (room.services.includes('starter_kanto') && !state.story_flags.includes('got_kanto_starter')) {
    return ['choose charmander', 'choose squirtle', 'choose bulbasaur', 'talk'];
  }
  if (room.services.includes('starter_johto') && !state.story_flags.includes('got_johto_starter')) {
    return ['choose cyndaquil', 'choose totodile', 'choose chikorita', 'talk'];
  }
  if (room.wild.length > 0) sugs.push('search');
  if (room.boss && !state.story_flags.includes(room.boss.flag)) sugs.push('challenge');
  if (room.services.includes('heal')) sugs.push('heal');
  if (room.services.includes('shop')) sugs.push('shop');
  sugs.push('party');
  sugs.push('badges');
  return sugs.slice(0, 4);
}

function syncPokemonHud(campaign: CampaignState, state: PokemonMudState) {
  const lead = state.party[0];
  if (lead) {
    campaign.character.vitality = lead.hp;
    campaign.character.maxVitality = lead.maxHp;
  }
  const totalBalls = state.items.pokeball + state.items.greatball + state.items.ultraball;
  campaign.character.energy = totalBalls;
  campaign.character.maxEnergy = Math.max(20, totalBalls);
  campaign.character.signature = state.badges.length;
  campaign.character.maxSignature = 16;
}

function awardXpAndEvolve(mon: PokemonInstance, xpGain: number, state: PokemonMudState, badges: DiscoveryEventBadge[]): string[] {
  const notes: string[] = [];
  mon.xp += xpGain;
  const need = mon.level * 22;
  while (mon.xp >= need && mon.level < 100) {
    mon.xp -= need;
    mon.level += 1;
    const sp = DEX[String(mon.dex)];
    const refreshed = buildPokemonInstance(mon.dex, mon.level);
    const hpDiff = Math.max(2, refreshed.maxHp - mon.maxHp);
    mon.maxHp = refreshed.maxHp;
    mon.hp = Math.min(mon.maxHp, mon.hp + hpDiff);
    mon.atk = refreshed.atk;
    mon.def = refreshed.def;
    mon.spd = refreshed.spd;
    notes.push(`**${mon.name}** grew to **Lv.${mon.level}**!`);

    if (sp?.evolveTo && sp.evolveLv && mon.level >= sp.evolveLv && DEX[String(sp.evolveTo)]) {
      const oldName = mon.name;
      const evo = buildPokemonInstance(sp.evolveTo, mon.level);
      mon.dex = evo.dex;
      mon.name = evo.name;
      mon.types = evo.types;
      mon.maxHp = evo.maxHp;
      mon.hp = evo.maxHp;
      mon.atk = evo.atk;
      mon.def = evo.def;
      mon.spd = evo.spd;
      mon.moves = evo.moves;
      if (!state.pokedex_caught.includes(evo.dex)) state.pokedex_caught.push(evo.dex);
      notes.push(`WHAT?! **${oldName}** evolved into **${evo.name}**!!`);
      badges.push({ type: 'level_up', label: `Evolved: ${evo.name}!` });
    }
  }
  return notes;
}

export function executePokemonMudCommand(
  campaign: CampaignState,
  input: string
): { narrative: string; badges: DiscoveryEventBadge[]; suggestedActions: string[] } {
  const state = ensurePokemonState(campaign);
  const room = getPokemonRoom(state.current_room_id);
  const badges: DiscoveryEventBadge[] = [];
  const raw = input.trim();
  const lower = raw.toLowerCase();

  // ======================== ACTIVE POKEMON BATTLE ========================
  if (state.active_battle) {
    const b = state.active_battle;
    const enemy = b.enemyTeam[b.enemyIndex];
    const lead = state.party[b.activePartyIndex] ?? state.party[0];

    if (/^(run|flee|escape)$/.test(lower)) {
      if (b.kind !== 'wild') {
        return {
          narrative: `No! There's no running from a Trainer battle against **${b.trainerName}**!`,
          badges,
          suggestedActions: getPokemonSuggestions(state),
        };
      }
      state.active_battle = null;
      syncPokemonHud(campaign, state);
      return {
        narrative: `Got away safely from wild **${enemy.name}**!\n\n${formatPokemonRoom(state)}`,
        badges,
        suggestedActions: getPokemonSuggestions(state),
      };
    }

    if (/^(switch|swap)\s+(\d+)/.test(lower)) {
      const slot = parseInt(lower.match(/\d+/)?.[0] ?? '1', 10) - 1;
      if (slot >= 0 && slot < state.party.length && state.party[slot].hp > 0) {
        b.activePartyIndex = slot;
        syncPokemonHud(campaign, state);
        return {
          narrative: `Go! **${state.party[slot].name}** (Lv.${state.party[slot].level}, HP ${state.party[slot].hp}/${state.party[slot].maxHp})!`,
          badges,
          suggestedActions: getPokemonSuggestions(state),
        };
      }
      return {
        narrative: `Choose a healthy party slot (1–${state.party.length}).`,
        badges,
        suggestedActions: getPokemonSuggestions(state),
      };
    }

    const lines: string[] = [];

    // Use Potion
    if (/^(potion|super potion|heal)$/.test(lower)) {
      const useSuper = lower.includes('super') && state.items.super_potion > 0;
      if (useSuper) {
        state.items.super_potion -= 1;
        lead.hp = Math.min(lead.maxHp, lead.hp + 70);
        lines.push(`Used a **Super Potion** on **${lead.name}**! (HP: ${lead.hp}/${lead.maxHp})`);
      } else if (state.items.potion > 0) {
        state.items.potion -= 1;
        lead.hp = Math.min(lead.maxHp, lead.hp + 35);
        lines.push(`Used a **Potion** on **${lead.name}**! (HP: ${lead.hp}/${lead.maxHp})`);
      } else {
        return {
          narrative: `You're out of Potions!`,
          badges,
          suggestedActions: getPokemonSuggestions(state),
        };
      }
    }
    // Throw Poké Ball (wild only)
    else if (/^(catch|throw|pokeball|greatball|ultraball)/.test(lower)) {
      if (b.kind !== 'wild') {
        return {
          narrative: `You can't catch another Trainer's Pokémon!`,
          badges,
          suggestedActions: getPokemonSuggestions(state),
        };
      }
      const ballType =
        lower.includes('ultra') && state.items.ultraball > 0
          ? 'ultraball'
          : lower.includes('great') && state.items.greatball > 0
            ? 'greatball'
            : state.items.pokeball > 0
              ? 'pokeball'
              : state.items.greatball > 0
                ? 'greatball'
                : state.items.ultraball > 0
                  ? 'ultraball'
                  : null;
      if (!ballType) {
        return {
          narrative: `You're out of Poké Balls! Buy more at any Poké Mart (type "shop").`,
          badges,
          suggestedActions: getPokemonSuggestions(state),
        };
      }
      state.items[ballType] -= 1;
      const mult = ballType === 'ultraball' ? 2.2 : ballType === 'greatball' ? 1.5 : 1.0;
      const hpRatio = enemy.hp / enemy.maxHp;
      const catchOdds = Math.min(95, Math.round((1.15 - hpRatio * 0.7) * 55 * mult));
      const roll = ((b.round * 41 + enemy.hp * 13 + enemy.dex * 7) % 100);
      if (roll < catchOdds) {
        state.active_battle = null;
        if (!state.pokedex_caught.includes(enemy.dex)) {
          state.pokedex_caught.push(enemy.dex);
        }
        if (state.party.length < 6) {
          state.party.push({ ...enemy });
        } else {
          state.pc_box.push({ ...enemy });
        }
        badges.push({ type: 'item', label: `Caught: ${enemy.name} (#${enemy.dex})` });
        syncPokemonHud(campaign, state);
        return {
          narrative:
            `You threw a **${ballType === 'ultraball' ? 'Ultra Ball' : ballType === 'greatball' ? 'Great Ball' : 'Poké Ball'}**... *click!*\n\n` +
            `**GOTCHA! ${enemy.name} (Lv.${enemy.level}) was caught!**\n` +
            `• Registered #${String(enemy.dex).padStart(3, '0')} in your Pokédex (**${state.pokedex_caught.length}/${POKEMON_TOTAL_SPECIES}** caught).\n` +
            `• ${state.party.length <= 6 ? 'Added to your active Party!' : 'Transferred to Bill’s PC Box!'}`,
          badges,
          suggestedActions: getPokemonSuggestions(state),
        };
      } else {
        lines.push(`You threw a **${ballType}**... Oh no! Wild **${enemy.name}** broke free!`);
      }
    }
    // Attack with Move
    else {
      const q = lower.replace(/^(attack|use|move)\s*/, '').trim();
      const move =
        lead.moves.find((m) => q && m.name.toLowerCase().includes(q)) ??
        lead.moves[lead.moves.length - 1];
      const eff = typeEffectiveness(move.type, enemy.types);
      const stab = lead.types.includes(move.type) ? 1.25 : 1.0;
      const dmg =
        eff === 0
          ? 0
          : Math.max(4, Math.round((((2 * lead.level) / 5 + 2) * move.power * (lead.atk / Math.max(10, enemy.def)) / 36 + 3) * stab * eff));
      enemy.hp = Math.max(0, enemy.hp - dmg);
      const effText = eff >= 2 ? " It's SUPER EFFECTIVE!" : eff === 0 ? " It doesn't affect them!" : eff < 1 ? " It's not very effective..." : '';
      lines.push(`**${lead.name}** used **${move.name}** (${move.type}) -> **${dmg} DMG**!${effText} (${enemy.name} HP: ${enemy.hp}/${enemy.maxHp})`);

      if (enemy.hp <= 0) {
        const xpGain = Math.round(enemy.level * (b.kind === 'wild' ? 14 : 24));
        const evoNotes = awardXpAndEvolve(lead, xpGain, state, badges);
        lines.push(`**${enemy.name}** fainted! **${lead.name}** gained **+${xpGain} XP**.${evoNotes.length ? ' ' + evoNotes.join(' ') : ''}`);

        if (b.enemyIndex + 1 < b.enemyTeam.length) {
          b.enemyIndex += 1;
          const nextMon = b.enemyTeam[b.enemyIndex];
          lines.push(`\n**${b.trainerName}** sends out **${nextMon.name}** (Lv.${nextMon.level}, ${nextMon.types.join('/')}, HP ${nextMon.hp}/${nextMon.maxHp})!`);
          syncPokemonHud(campaign, state);
          return { narrative: lines.join('\n'), badges, suggestedActions: getPokemonSuggestions(state) };
        }

        // Victory!
        state.active_battle = null;
        if (b.rewardMoney > 0) {
          campaign.character.currency += b.rewardMoney;
          lines.push(`\n**VICTORY!** You won **${b.rewardMoney.toLocaleString()} Pokédollars**!`);
        }
        if (b.rewardBadge && !state.badges.includes(b.rewardBadge)) {
          state.badges.push(b.rewardBadge);
          badges.push({ type: 'quest', label: `Badge: ${b.rewardBadge}!` });
          lines.push(`You received the **${b.rewardBadge}**! (Total Badges: **${state.badges.length}/16**)`);
        }
        if (b.rewardFlag && !state.story_flags.includes(b.rewardFlag)) {
          state.story_flags.push(b.rewardFlag);
          badges.push({ type: 'quest', label: `Story: ${b.rewardFlag}` });
          if (b.rewardFlag === 'kanto_champion') {
            lines.push(`**WELCOME TO THE HALL OF FAME!** Cerulean Cave (Mewtwo) and the **Magnet Train to Johto (New Bark Town)** are now unlocked!`);
          } else if (b.rewardFlag === 'defeated_red') {
            lines.push(`**LEGENDARY VICTORY!** You defeated Pokémon Trainer Red atop Mt. Silver and conquered both Kanto & Johto!`);
          }
        }
        syncPokemonHud(campaign, state);
        return { narrative: lines.join('\n'), badges, suggestedActions: getPokemonSuggestions(state) };
      }
    }

    // Enemy counter-attack
    const eMove = enemy.moves[b.round % enemy.moves.length];
    const eEff = typeEffectiveness(eMove.type, lead.types);
    const eStab = enemy.types.includes(eMove.type) ? 1.25 : 1.0;
    const eDmg =
      eEff === 0
        ? 0
        : Math.max(3, Math.round((((2 * enemy.level) / 5 + 2) * eMove.power * (enemy.atk / Math.max(10, lead.def)) / 40 + 2) * eStab * eEff));
    lead.hp = Math.max(0, lead.hp - eDmg);
    b.round += 1;
    lines.push(`• Foe **${enemy.name}** used **${eMove.name}** -> **-${eDmg} HP** (${lead.name} HP: ${lead.hp}/${lead.maxHp})`);

    if (lead.hp <= 0) {
      const nextAlive = state.party.findIndex((p) => p.hp > 0);
      if (nextAlive >= 0) {
        b.activePartyIndex = nextAlive;
        lines.push(`**${lead.name}** fainted! You send out **${state.party[nextAlive].name}** (Lv.${state.party[nextAlive].level})!`);
      } else {
        state.active_battle = null;
        for (const p of state.party) p.hp = p.maxHp;
        state.current_room_id = state.region === 'Johto' ? 'new_bark_town' : 'pallet_town';
        lines.push(`\nYour team whited out! You rushed back to **${getPokemonRoom(state.current_room_id).name}** where your Pokémon were fully healed.`);
      }
    }

    syncPokemonHud(campaign, state);
    return { narrative: lines.join('\n'), badges, suggestedActions: getPokemonSuggestions(state) };
  }

  // ======================== EXPLORATION & STORY ENGINE ========================

  // 1. Directional movement
  const dirAliases: Record<string, string> = {
    n: 'n', north: 'n', s: 's', south: 's', e: 'e', east: 'e', w: 'w', west: 'w', enter: 'enter', out: 'out',
  };
  let reqDir: string | null = null;
  const btnMatch = raw.match(/^\(([A-Z]+)\)\s+/);
  if (btnMatch) reqDir = btnMatch[1].toLowerCase();
  else {
    const stripped = lower.replace(/^(go|walk|move|head|travel|ride|take)\s+/, '').trim();
    if (dirAliases[lower]) reqDir = dirAliases[lower];
    else if (dirAliases[stripped]) reqDir = dirAliases[stripped];
  }

  if (reqDir && room.exits[reqDir]) {
    const ex = room.exits[reqDir];
    const chk = checkPokemonExit(state, ex);
    if (!chk.ok) {
      return {
        narrative: `**PATH LOCKED (${reqDir.toUpperCase()} → ${ex.label}):** ${chk.reason}`,
        badges,
        suggestedActions: getPokemonSuggestions(state),
      };
    }
    state.current_room_id = ex.to;
    const nextRoom = getPokemonRoom(ex.to);
    state.region = nextRoom.region;
    if (!state.visited_rooms.includes(ex.to)) {
      state.visited_rooms.push(ex.to);
      badges.push({ type: 'location', label: `Explored: ${nextRoom.name}` });
    }
    const curLoc = campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];
    if (curLoc) {
      curLoc.name = nextRoom.name;
      curLoc.region = nextRoom.region;
      curLoc.description = nextRoom.description;
    }
    syncPokemonHud(campaign, state);
    return {
      narrative: formatPokemonRoom(state),
      badges,
      suggestedActions: getPokemonSuggestions(state),
    };
  }

  // 2. Choose Starter (Kanto Oak's Lab OR Johto Prof. Elm's Lab)
  if (/^choose\s+/.test(lower)) {
    const pick = lower.replace(/^choose\s+/, '').trim();
    const kantoMap: Record<string, number> = { bulbasaur: 1, charmander: 4, squirtle: 7 };
    const johtoMap: Record<string, number> = { chikorita: 152, cyndaquil: 155, totodile: 158 };

    if (room.services.includes('starter_kanto') && kantoMap[pick]) {
      if (state.story_flags.includes('got_kanto_starter')) {
        return { narrative: `You already received your Kanto starter from Professor Oak!`, badges, suggestedActions: getPokemonSuggestions(state) };
      }
      const mon = buildPokemonInstance(kantoMap[pick], 5);
      state.party.push(mon);
      if (!state.pokedex_caught.includes(mon.dex)) state.pokedex_caught.push(mon.dex);
      state.story_flags.push('got_kanto_starter');
      badges.push({ type: 'quest', label: `Starter: ${mon.name}!` });
      syncPokemonHud(campaign, state);
      return {
        narrative:
          `Professor Oak hands you the Poké Ball! You received **${mon.name}** (Lv.5, ${mon.types.join('/')}, HP ${mon.maxHp}) and the **Kanto/Johto Pokédex**!\n\n` +
          `Head West to **Pallet Town**, then North onto **Route 1** to begin your journey!`,
        badges,
        suggestedActions: ['(W) Pallet Town', 'party', 'look'],
      };
    }

    if (room.services.includes('starter_johto') && johtoMap[pick]) {
      if (state.story_flags.includes('got_johto_starter')) {
        return { narrative: `You already received your Johto starter from Professor Elm!`, badges, suggestedActions: getPokemonSuggestions(state) };
      }
      const mon = buildPokemonInstance(johtoMap[pick], 15);
      if (state.party.length < 6) state.party.push(mon);
      else state.pc_box.push(mon);
      if (!state.pokedex_caught.includes(mon.dex)) state.pokedex_caught.push(mon.dex);
      state.story_flags.push('got_johto_starter');
      badges.push({ type: 'quest', label: `Johto Starter: ${mon.name}!` });
      syncPokemonHud(campaign, state);
      return {
        narrative: `Professor Elm smiles! You received **${mon.name}** (Lv.15, ${mon.types.join('/')}) for your Johto Gym challenge!`,
        badges,
        suggestedActions: ['(W) Route 29 -> Cherrygrove City', 'party', 'look'],
      };
    }
  }

  // 3. Look / Talk
  if (/^(l|look|exits)$/.test(lower)) {
    return { narrative: formatPokemonRoom(state), badges, suggestedActions: getPokemonSuggestions(state) };
  }
  if (/^(talk|speak|npc)/.test(lower)) {
    if (room.npc) {
      return { narrative: room.npc.text, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    return { narrative: `There is no one else to talk to in ${room.name}.`, badges, suggestedActions: getPokemonSuggestions(state) };
  }

  // 4. Heal (Pokémon Center)
  if (/^(heal|rest|center)$/.test(lower)) {
    if (!room.services.includes('heal')) {
      return { narrative: `No Pokémon Center here. Visit any city or town to heal your party.`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    for (const p of state.party) p.hp = p.maxHp;
    syncPokemonHud(campaign, state);
    return {
      narrative: `Nurse Joy smiles: *"We've restored your fighting Pokémon to full health!"* All **${state.party.length}** party Pokémon are at 100% HP.`,
      badges,
      suggestedActions: getPokemonSuggestions(state),
    };
  }

  // 5. Poké Mart Shop / Buy
  if (/^(shop|mart|list)$/.test(lower)) {
    if (!room.services.includes('shop')) {
      return { narrative: `No Poké Mart here. Visit any city to buy Poké Balls and Potions.`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    return {
      narrative:
        `**Poké Mart** (Your Pokédollars: ${campaign.character.currency.toLocaleString()} ₽)\n\n` +
        `• Poké Ball — 200 ₽ (type "buy pokeball")\n` +
        `• Great Ball — 600 ₽ (type "buy greatball")\n` +
        `• Ultra Ball — 1,200 ₽ (type "buy ultraball")\n` +
        `• Potion (+35 HP) — 300 ₽ (type "buy potion")\n` +
        `• Super Potion (+70 HP) — 700 ₽ (type "buy super potion")`,
      badges,
      suggestedActions: ['buy pokeball', 'buy greatball', 'buy potion', 'look'],
    };
  }
  if (/^buy\s+/.test(lower)) {
    if (!room.services.includes('shop')) {
      return { narrative: `You need to be at a city Poké Mart to buy items.`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    const q = lower.replace(/^buy\s+/, '').trim();
    const catalog: { key: keyof PokemonMudState['items']; match: string; name: string; cost: number }[] = [
      { key: 'super_potion', match: 'super', name: 'Super Potion', cost: 700 },
      { key: 'potion', match: 'potion', name: 'Potion', cost: 300 },
      { key: 'ultraball', match: 'ultra', name: 'Ultra Ball', cost: 1200 },
      { key: 'greatball', match: 'great', name: 'Great Ball', cost: 600 },
      { key: 'pokeball', match: 'poke', name: 'Poké Ball', cost: 200 },
    ];
    const item = catalog.find((c) => q.includes(c.match));
    if (!item) return { narrative: `Type "shop" to see available Poké Mart items.`, badges, suggestedActions: ['shop', 'look'] };
    if (campaign.character.currency < item.cost) {
      return { narrative: `Not enough Pokédollars! ${item.name} costs ${item.cost} ₽ (you have ${campaign.character.currency} ₽).`, badges, suggestedActions: ['look'] };
    }
    campaign.character.currency -= item.cost;
    state.items[item.key] += 1;
    syncPokemonHud(campaign, state);
    return {
      narrative: `Bought 1 **${item.name}** for ${item.cost} ₽! (Remaining: ${campaign.character.currency.toLocaleString()} ₽)`,
      badges: [{ type: 'item', label: `Bought: ${item.name}` }],
      suggestedActions: getPokemonSuggestions(state),
    };
  }

  // 6. Party / Pokédex / Badges / Quests
  if (/^(party|team|pokemon)$/.test(lower)) {
    if (state.party.length === 0) {
      return { narrative: `You don't have any Pokémon yet! Head to **Professor Oak's Lab** (East of Pallet Town).`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    const list = state.party
      .map((p, i) => `${i + 1}. **${p.name}** (#${String(p.dex).padStart(3, '0')}, ${p.types.join('/')}) — Lv.${p.level} | HP ${p.hp}/${p.maxHp} | Moves: ${p.moves.map((m) => m.name).join(', ')}`)
      .join('\n');
    return {
      narrative: `**Your Party (${state.party.length}/6)** · PC Box: ${state.pc_box.length}\n\n${list}\n\nBag: ${state.items.pokeball} Poké Balls, ${state.items.greatball} Great Balls, ${state.items.ultraball} Ultra Balls, ${state.items.potion} Potions, ${state.items.super_potion} Super Potions.`,
      badges,
      suggestedActions: getPokemonSuggestions(state),
    };
  }
  if (/^(pokedex|dex|badges|quests|story)$/.test(lower)) {
    return {
      narrative:
        `**Trainer Card — ${state.region} Region**\n` +
        `• Badges (**${state.badges.length}/16**): ${state.badges.join(', ') || 'None yet'}\n` +
        `• Pokédex Caught: **${state.pokedex_caught.length}/${POKEMON_TOTAL_SPECIES}** (All Kanto #001–#151 & Johto #152–#251)\n` +
        `• Story Milestones: ${state.story_flags.join(', ') || 'Visit Prof. Oak’s Lab in Pallet Town'}\n` +
        `• Path: 8 Kanto Badges → Victory Road → Indigo Plateau (Champion Blue) → Magnet Train to Johto → 8 Johto Badges → **Mt. Silver (Red)**!`,
      badges,
      suggestedActions: getPokemonSuggestions(state),
    };
  }

  // 7. Search Tall Grass / Wild Encounter
  if (/^(search|grass|wild|hunt|encounter|fish)$/.test(lower)) {
    if (state.party.length === 0) {
      return { narrative: `Professor Oak's voice echoes: *"It's unsafe! Wild Pokémon live in tall grass! Visit my lab first!"*`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    if (room.wild.length === 0) {
      return { narrative: `No wild Pokémon appear inside ${room.name}. Head out to a Route, Forest, Cave, or Lake!`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    const dexNum = room.wild[(campaign.turn * 7 + state.pokedex_caught.length * 3) % room.wild.length];
    const lvSpan = Math.max(1, room.wild_lv[1] - room.wild_lv[0] + 1);
    const lv = room.wild_lv[0] + ((campaign.turn * 5) % lvSpan);
    const wildMon = buildPokemonInstance(dexNum, lv);
    const aliveIdx = Math.max(0, state.party.findIndex((p) => p.hp > 0));
    state.active_battle = {
      kind: 'wild',
      rewardMoney: 0,
      enemyTeam: [wildMon],
      enemyIndex: 0,
      activePartyIndex: aliveIdx,
      round: 1,
    };
    syncPokemonHud(campaign, state);
    return {
      narrative: `**A wild ${wildMon.name} (#${String(wildMon.dex).padStart(3, '0')}, Lv.${wildMon.level}, ${wildMon.types.join('/')}) appeared!**\n\nGo! **${state.party[aliveIdx].name}** (Lv.${state.party[aliveIdx].level}, HP ${state.party[aliveIdx].hp}/${state.party[aliveIdx].maxHp})!`,
      badges: [{ type: 'combat', label: `Wild ${wildMon.name}!` }],
      suggestedActions: getPokemonSuggestions(state),
    };
  }

  // 8. Challenge Gym Leader / Rocket / Elite Four / Red
  if (/^(challenge|gym|battle|fight|boss)$/.test(lower)) {
    if (state.party.length === 0) {
      return { narrative: `Pick your starter Pokémon at **Professor Oak's Lab** first!`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    if (!room.boss) {
      return { narrative: `There is no Gym Leader or Boss battle in ${room.name}.`, badges, suggestedActions: getPokemonSuggestions(state) };
    }
    if (room.boss.min_badges && state.badges.length < room.boss.min_badges) {
      return {
        narrative: `**${room.boss.trainerName}** requires **${room.boss.min_badges} Badges** before accepting your challenge (you have ${state.badges.length}).`,
        badges,
        suggestedActions: getPokemonSuggestions(state),
      };
    }
    const enemyTeam = room.boss.team.map(([d, lv]) => buildPokemonInstance(d, lv));
    const aliveIdx = Math.max(0, state.party.findIndex((p) => p.hp > 0));
    state.active_battle = {
      kind: room.boss.kind,
      trainerName: room.boss.trainerName,
      rewardBadge: room.boss.badge,
      rewardFlag: room.boss.flag,
      rewardMoney: room.boss.money,
      enemyTeam,
      enemyIndex: 0,
      activePartyIndex: aliveIdx,
      round: 1,
    };
    syncPokemonHud(campaign, state);
    return {
      narrative:
        `**${room.boss.trainerName}** wants to battle! (${enemyTeam.length} Pokémon)\n` +
        `${room.boss.trainerName} sends out **${enemyTeam[0].name}** (Lv.${enemyTeam[0].level}, ${enemyTeam[0].types.join('/')}, HP ${enemyTeam[0].maxHp})!\n\n` +
        `Go! **${state.party[aliveIdx].name}** (Lv.${state.party[aliveIdx].level})!`,
      badges: [{ type: 'combat', label: `Battle: ${room.boss.trainerName}` }],
      suggestedActions: getPokemonSuggestions(state),
    };
  }

  return {
    narrative:
      `Unrecognized command "${raw}" in **${room.name}**.\n\n` +
      `Valid commands: **n / s / e / w / enter**, **look**, **talk**, **search** (wild Pokémon), **challenge** (Gym/Boss), **heal**, **shop**, **buy <item>**, **party**, **pokedex**, **badges**.`,
    badges,
    suggestedActions: getPokemonSuggestions(state),
  };
}
