import rawWorld from '../data/cyberMudWorld.json';
import { CyberpunkRedState } from '../types/game';
import { MudGridNode } from './dbzMudWorld';

interface RawCyberRoom {
  v: number;
  a: string;
  n: string;
  d: string;
  sec: string;
  e: [string, number, string?][];
  m?: number[];
  o?: number[];
}

interface RawCyberMob {
  n: string;
  l: string;
  hp: number;
  s?: 1;
  inv?: number[];
}

interface RawCyberObj {
  n: string;
  l: string;
  c: number;
}

interface RawCyberWorld {
  startVnum: number;
  monorailVnum?: number;
  rooms: Record<string, RawCyberRoom>;
  mobs: Record<string, RawCyberMob>;
  objs: Record<string, RawCyberObj>;
}

const WORLD = rawWorld as unknown as RawCyberWorld;

export const CYBERMUD_START_VNUM = WORLD.startVnum || 30700; // AwakeMUD mortal_start_room: A motel coffin (Seattle)
export const CYBERMUD_TOTAL_ROOMS = Object.keys(WORLD.rooms).length;

export interface ResolvedCyberExit {
  dir: string; // N, E, S, W, U, D, NE, NW, SE, SW
  toVnum: number;
  toName: string;
  toArea: string;
  keyword?: string;
  isTransit?: boolean;
}

export interface ResolvedCyberShopItem {
  vnum: number;
  name: string;
  cost: number;
}

export interface ResolvedCyberMob {
  vnum: number;
  name: string;
  roomLine: string;
  hp: number;
  isShopkeeper: boolean;
  shopItems: ResolvedCyberShopItem[];
}

export interface ResolvedCyberObj {
  vnum: number;
  name: string;
  groundLine: string;
  cost: number;
}

export interface ResolvedCyberRoom {
  vnum: number;
  area: string;
  name: string;
  desc: string;
  sector: string;
  exits: ResolvedCyberExit[];
  mobs: ResolvedCyberMob[];
  objs: ResolvedCyberObj[];
}

export function getCyberMudRoom(vnum: number): ResolvedCyberRoom {
  const raw = WORLD.rooms[String(vnum)] ?? WORLD.rooms[String(CYBERMUD_START_VNUM)];
  const exits: ResolvedCyberExit[] = [];
  for (const [dir, toVnum, keyword] of raw.e) {
    const target = WORLD.rooms[String(toVnum)];
    if (!target) continue;
    exits.push({
      dir,
      toVnum,
      toName: target.n,
      toArea: target.a,
      ...(keyword ? { keyword } : {}),
    });
  }

  const mobs: ResolvedCyberMob[] = [];
  for (const mv of raw.m ?? []) {
    const m = WORLD.mobs[String(mv)];
    if (!m) continue;
    const shopItems: ResolvedCyberShopItem[] = m.s
      ? (m.inv ?? [])
          .map((ov) => {
            const o = WORLD.objs[String(ov)];
            if (!o) return null;
            return { vnum: ov, name: o.n, cost: o.c || 50 };
          })
          .filter((x): x is ResolvedCyberShopItem => Boolean(x))
      : [];
    mobs.push({
      vnum: mv,
      name: m.n,
      roomLine: m.l,
      hp: m.hp,
      isShopkeeper: Boolean(m.s),
      shopItems,
    });
  }

  const objs: ResolvedCyberObj[] = [];
  for (const ov of raw.o ?? []) {
    const o = WORLD.objs[String(ov)];
    if (!o) continue;
    objs.push({ vnum: ov, name: o.n, groundLine: o.l, cost: o.c });
  }

  return {
    vnum: raw.v,
    area: raw.a,
    name: raw.n,
    desc: raw.d,
    sector: raw.sec,
    exits,
    mobs,
    objs,
  };
}

export function formatExactCyberMudRoom(room: ResolvedCyberRoom): string {
  const exitsLine =
    room.exits
      .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
      .join(' · ') || 'None';

  const parts: string[] = [
    `${room.name}  [${room.area} · #${room.vnum}]`,
    room.desc,
    `[Exits: ${exitsLine}]`,
  ];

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

  return parts.join('\n\n');
}

export function getCyberMudSuggestions(room: ResolvedCyberRoom): string[] {
  const sugs: string[] = [];
  const shop = room.mobs.find((m) => m.isShopkeeper);
  if (shop) sugs.push('list');
  const npc = room.mobs.find((m) => !m.isShopkeeper);
  if (npc) sugs.push(`Talk to ${npc.name}`);
  if (room.objs.length > 0) sugs.push(`get ${room.objs[0].name}`);
  sugs.push('scan');
  sugs.push('look');
  return sugs.slice(0, 4);
}

const DIR_ALIASES: Record<string, string> = {
  n: 'N', north: 'N', e: 'E', east: 'E', s: 'S', south: 'S', w: 'W', west: 'W',
  u: 'U', up: 'U', d: 'D', down: 'D', ne: 'NE', northeast: 'NE', nw: 'NW', northwest: 'NW',
  se: 'SE', southeast: 'SE', sw: 'SW', southwest: 'SW',
};

export type CyberMudDirectCommand =
  | { type: 'move'; exit: ResolvedCyberExit }
  | { type: 'look' }
  | { type: 'exits' }
  | { type: 'scan' }
  | { type: 'list'; shop: ResolvedCyberMob }
  | { type: 'buy'; shop: ResolvedCyberMob; item: ResolvedCyberShopItem }
  | { type: 'get'; obj: ResolvedCyberObj };

export function parseCyberMudDirectCommand(
  input: string,
  room: ResolvedCyberRoom
): CyberMudDirectCommand | null {
  const raw = input.trim();
  const lower = raw.toLowerCase();

  const btnMatch = raw.match(/^\(([A-Z]+)\)\s+(.+)$/);
  if (btnMatch) {
    const dir = btnMatch[1];
    const targetLabel = btnMatch[2].replace(/\s*\[.*\]$/, '').trim().toLowerCase();
    const matched =
      room.exits.find((e) => e.dir === dir && e.toName.toLowerCase() === targetLabel) ??
      room.exits.find((e) => e.dir === dir);
    if (matched) return { type: 'move', exit: matched };
  }

  const stripped = lower.replace(/^(go|walk|move|head|step|travel|enter|climb|open)\s+(to\s+|the\s+)?/, '').trim();
  const dirCode = DIR_ALIASES[lower] ?? DIR_ALIASES[stripped];
  if (dirCode) {
    const matched = room.exits.find((e) => e.dir === dirCode);
    if (matched) return { type: 'move', exit: matched };
  }

  if (lower !== stripped || room.exits.some((e) => e.keyword && lower === e.keyword.toLowerCase())) {
    const byKw = room.exits.find((e) => e.keyword && stripped.includes(e.keyword.toLowerCase()));
    if (byKw) return { type: 'move', exit: byKw };
    const byName = room.exits.find(
      (e) =>
        e.toName.toLowerCase() === stripped ||
        (stripped.length >= 4 && e.toName.toLowerCase().includes(stripped))
    );
    if (byName) return { type: 'move', exit: byName };
  }

  if (/^(l|look|look around|room)$/.test(lower)) return { type: 'look' };
  if (/^(exits|where|map)$/.test(lower)) return { type: 'exits' };
  if (/^(scan|netscan|scout)$/.test(lower)) return { type: 'scan' };

  const shop = room.mobs.find((m) => m.isShopkeeper);
  if (shop && /^(list|shop|browse|wares)$/.test(lower)) {
    return { type: 'list', shop };
  }
  if (shop && lower.startsWith('buy ')) {
    const q = lower.slice(4).trim();
    const item = shop.shopItems.find((it) => it.name.toLowerCase().includes(q));
    if (item) return { type: 'buy', shop, item };
  }

  if (/^(get|take|pick up)\s+/.test(lower) && room.objs.length > 0) {
    const q = lower.replace(/^(get|take|pick up)\s+/, '').trim();
    const obj = room.objs.find((o) => o.name.toLowerCase().includes(q));
    if (obj) return { type: 'get', obj };
  }

  return null;
}

export function buildCyberMudPromptContext(vnum: number, cp?: CyberpunkRedState): string {
  const room = getCyberMudRoom(vnum);
  const exits = room.exits
    .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
    .join(', ');
  const mobs =
    room.mobs.map((m) => `${m.name} (HP ${m.hp}): "${m.roomLine}"`).join(' | ') ||
    'No one else in this room';
  const objs = room.objs.map((o) => o.name).join(', ') || 'None';

  return `EXACT AWAKEMUD SEATTLE ROOM (1-FOR-1 CANON — DO NOT INVENT FAKE EXITS OR CONTRADICT THIS ROOM):
- Room: ${room.name} (Area: ${room.area}, Room #${room.vnum}, Sector: ${room.sector})
- Exact Room Description: ${room.desc}
- Exact Exits: ${exits || 'None'}
- Exact NPCs/Mobs Here: ${mobs}
- Exact Objects Here: ${objs}${
    cp ? `\n- Cyberpunk State: ${cp.roleAbilityName} Rk.${cp.roleAbilityRank}, SP ${cp.armorSp}/${cp.maxArmorSp}, Humanity ${cp.humanity}/${cp.maxHumanity}, Luck ${cp.luck}/${cp.maxLuck}` : ''
  }`;
}

const DIR_DELTA: Record<string, [number, number]> = {
  N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0],
  NE: [1, -1], NW: [-1, -1], SE: [1, 1], SW: [-1, 1],
};

export function buildCyberMudLocalGrid(currentVnum: number, visitedVnums: number[] = []): MudGridNode[] {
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
    const room = getCyberMudRoom(vnum);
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
      exits: room.exits.map((e) => ({ dir: e.dir, toVnum: e.toVnum })),
    });

    if (depth >= 3) continue;
    for (const ex of room.exits) {
      if (placed.has(ex.toVnum)) continue;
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
