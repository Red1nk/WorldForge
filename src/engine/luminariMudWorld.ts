import rawWorld from '../data/luminariMudWorld.json';
import { FantasyDndState } from '../types/game';
import { MudGridNode } from './dbzMudWorld';

interface RawLumRoom {
  v: number;
  a: string;
  n: string;
  d: string;
  e: [string, number, string?][];
  m?: number[];
  o?: { n: string; c: number }[];
}

interface RawLumMob {
  n: string;
  l: string;
  lvl: number;
  s?: 1;
  inv?: { n: string; c: number }[];
}

interface RawLumWorld {
  startVnum: number;
  midgenVnum: number;
  rooms: Record<string, RawLumRoom>;
  mobs: Record<string, RawLumMob>;
}

const WORLD = rawWorld as unknown as RawLumWorld;

export const LUMINARI_START_VNUM = WORLD.startVnum || 100; // Temple of Sanctum (Sanctus)
export const LUMINARI_MIDGEN_VNUM = WORLD.midgenVnum || 3001; // Temple of Midgen
export const LUMINARI_TOTAL_ROOMS = Object.keys(WORLD.rooms).length;

export interface ResolvedLumExit {
  dir: string; // N, E, S, W, U, D, NW, NE, SE, SW, PORTAL
  toVnum: number;
  toName: string;
  toArea: string;
  keyword?: string;
  isPortal?: boolean;
}

export interface ResolvedLumMob {
  vnum: number;
  name: string;
  roomLine: string;
  level: number;
  isShopkeeper: boolean;
  shopItems: { name: string; cost: number }[];
}

export interface ResolvedLumRoom {
  vnum: number;
  area: string;
  name: string;
  desc: string;
  exits: ResolvedLumExit[];
  mobs: ResolvedLumMob[];
  objs: { name: string; cost: number }[];
}

// Portal links mirroring LuminariMUD's in-game temple portals (Sanctus #100 <-> Midgen #3001)
const PORTAL_LINKS: Record<number, { toVnum: number; label: string }[]> = {
  100: [{ toVnum: 3001, label: 'The Temple Of Midgen (Portal)' }],
  3001: [{ toVnum: 100, label: 'Temple of Sanctum, Sanctus (Portal)' }],
  3054: [{ toVnum: 100, label: 'Temple of Sanctum, Sanctus (Portal)' }],
};

export function getLuminariRoom(vnum: number): ResolvedLumRoom {
  const raw = WORLD.rooms[String(vnum)] ?? WORLD.rooms[String(LUMINARI_START_VNUM)];
  const exits: ResolvedLumExit[] = [];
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

  for (const p of PORTAL_LINKS[raw.v] ?? []) {
    const target = WORLD.rooms[String(p.toVnum)];
    if (target && !exits.some((e) => e.toVnum === p.toVnum)) {
      exits.push({
        dir: 'PORTAL',
        toVnum: p.toVnum,
        toName: p.label,
        toArea: target.a,
        isPortal: true,
      });
    }
  }

  const mobs: ResolvedLumMob[] = [];
  for (const mv of raw.m ?? []) {
    const m = WORLD.mobs[String(mv)];
    if (!m) continue;
    mobs.push({
      vnum: mv,
      name: m.n,
      roomLine: m.l,
      level: m.lvl,
      isShopkeeper: Boolean(m.s),
      shopItems: (m.inv ?? []).map((it) => ({ name: it.n, cost: it.c || 50 })),
    });
  }

  const objs = (raw.o ?? []).map((o) => ({ name: o.n, cost: o.c || 25 }));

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

export function formatExactLuminariRoom(room: ResolvedLumRoom): string {
  const walkExits = room.exits.filter((e) => !e.isPortal);
  const portalExits = room.exits.filter((e) => e.isPortal);

  const exitsLine =
    walkExits
      .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
      .join(' · ') || 'None';

  const parts: string[] = [
    `${room.name}  [${room.area} · #${room.vnum}]`,
    room.desc,
    `[Exits: ${exitsLine}]`,
  ];

  if (portalExits.length > 0) {
    parts.push(`[Portal: ${portalExits.map((e) => e.toName).join(' · ')}]`);
  }

  if (room.objs.length > 0) {
    parts.push(room.objs.map((o) => `• ${o.name} is here.`).join('\n'));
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

export function getLuminariSuggestions(room: ResolvedLumRoom): string[] {
  const sugs: string[] = [];
  const shop = room.mobs.find((m) => m.isShopkeeper);
  if (shop) sugs.push('list');
  const npc = room.mobs.find((m) => !m.isShopkeeper);
  if (npc) sugs.push(`Talk to ${npc.name}`);
  if (room.objs.length > 0) sugs.push(`Inspect ${room.objs[0].name}`);
  sugs.push('scan');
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

export type LumDirectCommand =
  | { type: 'move'; exit: ResolvedLumExit }
  | { type: 'look' }
  | { type: 'exits' }
  | { type: 'scan' }
  | { type: 'list'; shop: ResolvedLumMob }
  | { type: 'buy'; shop: ResolvedLumMob; item: { name: string; cost: number } }
  | { type: 'get'; obj: { name: string; cost: number } };

export function parseLuminariDirectCommand(
  input: string,
  room: ResolvedLumRoom
): LumDirectCommand | null {
  const raw = input.trim();
  const lower = raw.toLowerCase();

  // 1. Exact button format: "(N) ..." or "(PORTAL) ..."
  const btnMatch = raw.match(/^\(([A-Z]+)\)\s+(.+)$/);
  if (btnMatch) {
    const dir = btnMatch[1];
    const targetLabel = btnMatch[2].replace(/\s*\[.*\]$/, '').trim().toLowerCase();
    const matched =
      room.exits.find((e) => e.dir === dir && e.toName.toLowerCase() === targetLabel) ??
      room.exits.find((e) => e.dir === dir);
    if (matched) return { type: 'move', exit: matched };
  }

  // 2. Direct direction or "go <dir|room|portal>"
  const stripped = lower.replace(/^(go|walk|move|head|step|travel|enter|climb|open|use)\s+(to\s+|through\s+)?/, '').trim();
  const dirCode = DIR_ALIASES[lower] ?? DIR_ALIASES[stripped];
  if (dirCode) {
    const matched = room.exits.find((e) => e.dir === dirCode);
    if (matched) return { type: 'move', exit: matched };
  }

  if (lower !== stripped || lower === 'portal' || room.exits.some((e) => e.keyword && lower === e.keyword.toLowerCase())) {
    if (stripped.includes('portal')) {
      const p = room.exits.find((e) => e.isPortal);
      if (p) return { type: 'move', exit: p };
    }
    const byKw = room.exits.find((e) => e.keyword && stripped.includes(e.keyword.toLowerCase()));
    if (byKw) return { type: 'move', exit: byKw };
    const byName = room.exits.find(
      (e) =>
        e.toName.toLowerCase() === stripped ||
        (stripped.length >= 4 && e.toName.toLowerCase().includes(stripped))
    );
    if (byName) return { type: 'move', exit: byName };
  }

  // 3. Look / Exits / Scan
  if (/^(l|look|look around|room)$/.test(lower)) return { type: 'look' };
  if (/^(exits|where|map)$/.test(lower)) return { type: 'exits' };
  if (/^(scan|consider|con|scout)$/.test(lower)) return { type: 'scan' };

  // 4. Shop list / buy
  const shop = room.mobs.find((m) => m.isShopkeeper);
  if (shop && /^(list|shop|browse|wares)$/.test(lower)) {
    return { type: 'list', shop };
  }
  if (shop && lower.startsWith('buy ')) {
    const q = lower.slice(4).trim();
    const item = shop.shopItems.find((it) => it.name.toLowerCase().includes(q));
    if (item) return { type: 'buy', shop, item };
  }

  // 5. Get ground object
  if (/^(get|take|pick up)\s+/.test(lower) && room.objs.length > 0) {
    const q = lower.replace(/^(get|take|pick up)\s+/, '').trim();
    const obj = room.objs.find((o) => o.name.toLowerCase().includes(q));
    if (obj) return { type: 'get', obj };
  }

  return null;
}

export function buildLuminariPromptContext(vnum: number, f?: FantasyDndState): string {
  const room = getLuminariRoom(vnum);
  const exits = room.exits
    .filter((e) => !e.isPortal)
    .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
    .join(', ');
  const mobs =
    room.mobs.map((m) => `${m.name} (Lv.${m.level}): "${m.roomLine}"`).join(' | ') ||
    'No one else in this room';
  const objs = room.objs.map((o) => o.name).join(', ') || 'None';

  return `EXACT LUMINARIMUD ROOM (1-FOR-1 CANON — DO NOT INVENT FAKE EXITS OR CONTRADICT THIS ROOM):
- Room: ${room.name} (Zone: ${room.area}, Room #${room.vnum})
- Exact Room Description: ${room.desc}
- Exact Exits: ${exits || 'None'}
- Exact NPCs/Mobs Here: ${mobs}
- Exact Objects Here: ${objs}${
    f ? `\n- D&D Rules State: Tier ${f.tierOfPlay}, Proficiency +${f.proficiencyBonus}, Hit Dice ${f.hitDiceRemaining}` : ''
  }`;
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

export function buildLuminariLocalGrid(currentVnum: number, visitedVnums: number[] = []): MudGridNode[] {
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
    const room = getLuminariRoom(vnum);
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
      exits: room.exits.filter((e) => !e.isPortal).map((e) => ({ dir: e.dir, toVnum: e.toVnum })),
    });

    if (depth >= 3) continue;
    for (const ex of room.exits) {
      if (ex.isPortal || placed.has(ex.toVnum)) continue;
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
