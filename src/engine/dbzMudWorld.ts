import rawWorld from '../data/dbzMudWorld.json';
import { DbzMudState } from '../types/game';

interface RawMudRoom {
  v: number;
  a: string;
  n: string;
  d: string;
  e: [string, number, string?][];
  m?: number[];
  o?: number[];
}

interface RawMudMob {
  n: string;
  l: string;
  pl: number;
  s?: 1;
  g?: string;
  inv?: number[];
}

interface RawMudObj {
  n: string;
  l: string;
  c: number;
}

interface RawMudWorld {
  startVnum: number;
  templeVnum: number;
  spaceportVnum: number;
  areaEntryVnums: Record<string, number>;
  rooms: Record<string, RawMudRoom>;
  mobs: Record<string, RawMudMob>;
  objs: Record<string, RawMudObj>;
}

const WORLD = rawWorld as unknown as RawMudWorld;

export const DBZ_MUD_START_VNUM = WORLD.startVnum || 9000;
export const DBZ_MUD_SPACEPORT_VNUM = WORLD.spaceportVnum || 9042;
export const DBZ_MUD_TOTAL_ROOMS = Object.keys(WORLD.rooms).length;

export interface ResolvedMudExit {
  dir: string; // N, E, S, W, U, D, NE, NW, SE, SW, PORTAL, SHUTTLE
  toVnum: number;
  toName: string;
  toArea: string;
  keyword?: string;
  isShuttle?: boolean;
}

export interface ResolvedMudShopItem {
  vnum: number;
  name: string;
  cost: number;
}

export interface ResolvedMudMob {
  vnum: number;
  name: string;
  roomLine: string;
  pl: number;
  isShopkeeper: boolean;
  greet?: string;
  shopItems: ResolvedMudShopItem[];
}

export interface ResolvedMudObj {
  vnum: number;
  name: string;
  groundLine: string;
  cost: number;
}

export interface ResolvedMudRoom {
  vnum: number;
  area: string;
  name: string;
  desc: string;
  exits: ResolvedMudExit[];
  mobs: ResolvedMudMob[];
  objs: ResolvedMudObj[];
}

// Major planet/zone hubs reachable from Space Port Delta (#9042) and able to fly back to Space Port Delta
const SHUTTLE_HUBS: { label: string; vnum: number }[] = [
  { label: 'Space Port Delta (South City)', vnum: 9042 },
  { label: 'Capsule Corporation', vnum: 110000 },
  { label: 'Satan City', vnum: 3700 },
  { label: "Roshi's Island", vnum: 2125 },
  { label: "Kame's Lookout / Korin's Tower", vnum: 2000 },
  { label: "Gero's Lab", vnum: 2300 },
  { label: 'Planet Namek', vnum: 5000 },
  { label: 'Fake Namek', vnum: 40000 },
  { label: "Frieza's Ship", vnum: 3000 },
  { label: 'The Big Gete Star', vnum: 100000 },
  { label: 'The After Life', vnum: 1500 },
  { label: 'Snake Way', vnum: 100300 },
];

const SHUTTLE_VNUM_SET = new Set(SHUTTLE_HUBS.map((h) => h.vnum));

export function getMudRoom(vnum: number): ResolvedMudRoom {
  const raw = WORLD.rooms[String(vnum)] ?? WORLD.rooms[String(DBZ_MUD_START_VNUM)];
  const exits: ResolvedMudExit[] = raw.e
    .map(([dir, toVnum, keyword]) => {
      const target = WORLD.rooms[String(toVnum)];
      if (!target) return null;
      return {
        dir,
        toVnum,
        toName: target.n,
        toArea: target.a,
        ...(keyword ? { keyword } : {}),
      };
    })
    .filter((x): x is ResolvedMudExit => Boolean(x));

  // Add shuttle/flight links at Space Port Delta (#9042) and major planet/zone entry hubs
  if (SHUTTLE_VNUM_SET.has(raw.v)) {
    if (raw.v === DBZ_MUD_SPACEPORT_VNUM) {
      for (const hub of SHUTTLE_HUBS) {
        if (hub.vnum === raw.v) continue;
        const target = WORLD.rooms[String(hub.vnum)];
        if (target && !exits.some((e) => e.toVnum === hub.vnum)) {
          exits.push({
            dir: 'FLY',
            toVnum: hub.vnum,
            toName: hub.label,
            toArea: target.a,
            isShuttle: true,
          });
        }
      }
    } else {
      const sp = WORLD.rooms[String(DBZ_MUD_SPACEPORT_VNUM)];
      if (sp && !exits.some((e) => e.toVnum === DBZ_MUD_SPACEPORT_VNUM)) {
        exits.push({
          dir: 'FLY',
          toVnum: DBZ_MUD_SPACEPORT_VNUM,
          toName: 'Space Port Delta (South City)',
          toArea: sp.a,
          isShuttle: true,
        });
      }
    }
  }

  const mobs: ResolvedMudMob[] = [];
  for (const mv of raw.m ?? []) {
    const m = WORLD.mobs[String(mv)];
    if (!m) continue;
    const shopItems: ResolvedMudShopItem[] = m.s
      ? (m.inv ?? [])
          .map((ov) => {
            const o = WORLD.objs[String(ov)];
            if (!o) return null;
            return { vnum: ov, name: o.n, cost: o.c || 250 };
          })
          .filter((x): x is ResolvedMudShopItem => Boolean(x))
      : [];
    mobs.push({
      vnum: mv,
      name: m.n,
      roomLine: m.l,
      pl: m.pl,
      isShopkeeper: Boolean(m.s),
      greet: m.g,
      shopItems,
    });
  }

  const objs: ResolvedMudObj[] = (raw.o ?? [])
    .map((ov) => {
      const o = WORLD.objs[String(ov)];
      if (!o) return null;
      return {
        vnum: ov,
        name: o.n,
        groundLine: o.l,
        cost: o.c,
      };
    })
    .filter((x): x is ResolvedMudObj => Boolean(x));

  return {
    vnum: raw.v,
    area: raw.a,
    name: raw.n,
    desc: raw.d,
    exits,
    mobs,
    objs,
  };
}

export function formatExactMudRoom(room: ResolvedMudRoom, showGreet = true): string {
  const walkExits = room.exits.filter((e) => !e.isShuttle);
  const shuttleExits = room.exits.filter((e) => e.isShuttle);

  const exitsLine =
    walkExits
      .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
      .join(' · ') || 'None';

  const parts: string[] = [
    `${room.name}  [${room.area} · #${room.vnum}]`,
    room.desc,
    `[Exits: ${exitsLine}]`,
  ];

  if (shuttleExits.length > 0) {
    parts.push(
      `[Spaceport / Flight: ${shuttleExits.map((e) => e.toName).slice(0, 6).join(' · ')}${shuttleExits.length > 6 ? ' …' : ''}]`
    );
  }

  if (room.objs.length > 0) {
    parts.push(room.objs.map((o) => `• ${o.groundLine}`).join('\n'));
  }

  if (room.mobs.length > 0) {
    parts.push(
      room.mobs
        .map((m) => `• ${m.roomLine}${m.isShopkeeper ? ' [Shop: type "list"]' : ''}`)
        .join('\n')
    );
  }

  if (showGreet) {
    const greeter = room.mobs.find((m) => m.greet);
    if (greeter?.greet) {
      parts.push(`${greeter.name} tells you: "${greeter.greet}"`);
    }
  }

  return parts.join('\n\n');
}

export function getMudRoomSuggestions(room: ResolvedMudRoom): string[] {
  const sugs: string[] = [];
  const shop = room.mobs.find((m) => m.isShopkeeper);
  if (shop) sugs.push('list');
  const npc = room.mobs.find((m) => !m.isShopkeeper);
  if (npc) sugs.push(`Talk to ${npc.name}`);
  if (room.objs.length > 0) sugs.push(`Inspect ${room.objs[0].name}`);
  sugs.push('sense');
  sugs.push('look');
  return sugs.slice(0, 4);
}

const DIR_ALIASES: Record<string, string> = {
  n: 'N',
  north: 'N',
  e: 'E',
  east: 'E',
  s: 'S',
  south: 'S',
  w: 'W',
  west: 'W',
  u: 'U',
  up: 'U',
  d: 'D',
  down: 'D',
  ne: 'NE',
  northeast: 'NE',
  nw: 'NW',
  northwest: 'NW',
  se: 'SE',
  southeast: 'SE',
  sw: 'SW',
  southwest: 'SW',
};

export type MudDirectCommand =
  | { type: 'move'; exit: ResolvedMudExit }
  | { type: 'look' }
  | { type: 'exits' }
  | { type: 'list'; shop: ResolvedMudMob }
  | { type: 'buy'; shop: ResolvedMudMob; item: ResolvedMudShopItem }
  | { type: 'sense' }
  | { type: 'score' }
  | { type: 'get'; obj: ResolvedMudObj }
  | { type: 'fight'; mob: ResolvedMudMob };

export function parseMudDirectCommand(input: string, room: ResolvedMudRoom): MudDirectCommand | null {
  const raw = input.trim();
  const lower = raw.toLowerCase();

  // 1. Exact button format: "(N) Friendship Square" or "(FLY) Planet Namek"
  const btnMatch = raw.match(/^\(([A-Z]+)\)\s+(.+)$/);
  if (btnMatch) {
    const dir = btnMatch[1];
    const targetLabel = btnMatch[2].replace(/\s*\[.*\]$/, '').trim().toLowerCase();
    const matched =
      room.exits.find((e) => e.dir === dir && e.toName.toLowerCase() === targetLabel) ??
      room.exits.find((e) => e.dir === dir);
    if (matched) return { type: 'move', exit: matched };
  }

  // 2. Single-word or "go <dir>" movement: n, north, go west, walk east, enter grate
  const strippedGo = lower.replace(/^(go|walk|move|head|step|travel|fly|enter|climb|open)\s+(to\s+)?/, '').trim();
  const dirCode = DIR_ALIASES[lower] ?? DIR_ALIASES[strippedGo];
  if (dirCode) {
    const matched = room.exits.find((e) => e.dir === dirCode);
    if (matched) return { type: 'move', exit: matched };
  }

  // Match exit by door keyword (e.g. "grate") or target room name (e.g. "go dojo", "fly to planet namek")
  if (lower !== strippedGo || room.exits.some((e) => e.keyword && lower === e.keyword.toLowerCase())) {
    const byKeyword = room.exits.find((e) => e.keyword && strippedGo.includes(e.keyword.toLowerCase()));
    if (byKeyword) return { type: 'move', exit: byKeyword };
    const byName = room.exits.find(
      (e) =>
        e.toName.toLowerCase() === strippedGo ||
        (strippedGo.length >= 4 && e.toName.toLowerCase().includes(strippedGo))
    );
    if (byName) return { type: 'move', exit: byName };
  }

  // 3. Look / Exits / Sense / Score
  if (/^(l|look|look around|room)$/.test(lower)) return { type: 'look' };
  if (/^(exits|where|map)$/.test(lower)) return { type: 'exits' };
  if (/^(sense|scan|consider|ki sense)$/.test(lower)) return { type: 'sense' };
  if (/^(score|pl|power level|powerlevel|scouter|status)$/.test(lower)) return { type: 'score' };

  // 4. Shop list / buy
  const shop = room.mobs.find((m) => m.isShopkeeper);
  if (shop && /^(list|shop|browse|wares)$/.test(lower)) {
    return { type: 'list', shop };
  }
  if (shop && lower.startsWith('buy ')) {
    const query = lower.slice(4).trim();
    const item = shop.shopItems.find((it) => it.name.toLowerCase().includes(query));
    if (item) return { type: 'buy', shop, item };
  }

  // 5. Pick up ground object
  if (/^(get|take|pick up)\s+/.test(lower) && room.objs.length > 0) {
    const q = lower.replace(/^(get|take|pick up)\s+/, '').trim();
    const obj = room.objs.find((o) => o.name.toLowerCase().includes(q));
    if (obj) return { type: 'get', obj };
  }

  // 6. Direct combat / spar with exact mob in this room (e.g. "fight teacher", "spar instructor", "attack master")
  if (/\b(fight|attack|spar|kill|challenge|engage)\b/.test(lower) && room.mobs.length > 0) {
    const syn = lower
      .replace(/\binstructor\b/g, 'teacher master')
      .replace(/\bsensei\b/g, 'teacher master')
      .replace(/\btrainer\b/g, 'teacher master');
    const words = syn.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !['fight', 'attack', 'spar', 'kill', 'challenge', 'engage', 'the', 'with'].includes(w));
    const nonShop = room.mobs.filter((m) => !m.isShopkeeper);
    const pool = nonShop.length > 0 ? nonShop : room.mobs;
    const matched =
      (words.length > 0
        ? pool.find((m) => words.some((w) => m.name.toLowerCase().includes(w))) ??
          pool.find((m) => words.some((w) => m.roomLine.toLowerCase().includes(w)))
        : undefined) ?? pool[0];
    if (matched) return { type: 'fight', mob: matched };
  }

  return null;
}

/**
 * Builds the exact 1-for-1 MUD room grounding block for the AI DM when the player
 * does freeform roleplay in a Dragon Ball Saga MUD room.
 */
export function buildDbzMudPromptContext(vnum: number, dbz?: DbzMudState): string {
  const room = getMudRoom(vnum);
  const exits = room.exits
    .filter((e) => !e.isShuttle)
    .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
    .join(', ');
  const mobs =
    room.mobs.map((m) => `${m.name} (PL ${m.pl.toLocaleString()}): "${m.roomLine}"`).join(' | ') ||
    'No one else in this room';
  const objs = room.objs.map((o) => o.name).join(', ') || 'None';

  return `EXACT DRAGON BALL SAGA MUD ROOM (1-FOR-1 CANON — DO NOT INVENT FAKE EXITS OR CONTRADICT THIS ROOM):
- Room: ${room.name} (Area: ${room.area}, Room #${room.vnum})
- Exact Room Description: ${room.desc}
- Exact Exits: ${exits || 'None'}
- Exact Mobs/NPCs Here: ${mobs}
- Exact Objects Here: ${objs}${
    dbz
      ? `\n- Player Fighter State: Base PL ${dbz.powerLevel.toLocaleString()}, Form: ${dbz.activeForm}, Gravity: ${dbz.gravitySetting}x, Dragon Balls: ${dbz.dragonBallsFound.length}/7`
      : ''
  }`;
}

export interface MudGridNode {
  vnum: number;
  name: string;
  area: string;
  gx: number;
  gy: number;
  isCurrent: boolean;
  visited: boolean;
  hasMob: boolean;
  hasShop: boolean;
  exits: { dir: string; toVnum: number }[];
}

const DIR_DELTA: Record<string, [number, number]> = {
  N: [0, -1],
  S: [0, 1],
  E: [1, 0],
  W: [-1, 0],
  NE: [1, -1],
  NW: [-1, -1],
  SE: [1, 1],
  SW: [-1, 1],
};

/**
 * Computes a local 2D MUD room map centered at currentVnum (radius up to 3 hops)
 * for rendering on MapScreen.tsx.
 */
export function buildMudLocalGrid(currentVnum: number, visitedVnums: number[] = []): MudGridNode[] {
  const visitedSet = new Set(visitedVnums);
  visitedSet.add(currentVnum);

  const placed = new Map<number, MudGridNode>();
  const occupied = new Set<string>();
  const queue: { vnum: number; gx: number; gy: number; depth: number }[] = [
    { vnum: currentVnum, gx: 0, gy: 0, depth: 0 },
  ];
  occupied.add('0,0');

  while (queue.length > 0 && placed.size < 25) {
    const { vnum, gx, gy, depth } = queue.shift()!;
    if (placed.has(vnum)) continue;
    const room = getMudRoom(vnum);
    placed.set(vnum, {
      vnum,
      name: room.name,
      area: room.area,
      gx,
      gy,
      isCurrent: vnum === currentVnum,
      visited: visitedSet.has(vnum),
      hasMob: room.mobs.length > 0,
      hasShop: room.mobs.some((m) => m.isShopkeeper),
      exits: room.exits.filter((e) => !e.isShuttle).map((e) => ({ dir: e.dir, toVnum: e.toVnum })),
    });

    if (depth >= 3) continue;
    for (const ex of room.exits) {
      if (ex.isShuttle || placed.has(ex.toVnum)) continue;
      const d = DIR_DELTA[ex.dir];
      if (!d) continue;
      const nx = gx + d[0];
      const ny = gy + d[1];
      const key = `${nx},${ny}`;
      if (Math.abs(nx) <= 2 && Math.abs(ny) <= 3 && !occupied.has(key)) {
        occupied.add(key);
        queue.push({ vnum: ex.toVnum, gx: nx, gy: ny, depth: depth + 1 });
      }
    }
  }

  return Array.from(placed.values());
}
