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
}

interface RawCyberObj {
  n: string;
  l: string;
  c: number;
}

interface RawCyberWorld {
  startVnum: number;
  areaEntryVnums: Record<string, number>;
  rooms: Record<string, RawCyberRoom>;
  mobs: Record<string, RawCyberMob>;
  objs: Record<string, RawCyberObj>;
}

const WORLD = rawWorld as unknown as RawCyberWorld;

export const CYBERMUD_START_VNUM = WORLD.startVnum || 1;
export const CYBERMUD_TOTAL_ROOMS = Object.keys(WORLD.rooms).length;

export interface ResolvedCyberExit {
  dir: string; // N, E, S, W, U, D, BUS, etc.
  toVnum: number;
  toName: string;
  toArea: string;
  keyword?: string;
  isTransit?: boolean;
}

export interface ResolvedCyberMob {
  vnum: number;
  name: string;
  roomLine: string;
  hp: number;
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

// Gravbus Transit links connecting the Gravbus Boarding Area (#4) to SF General (#100) and SFSU (#200)
const TRANSIT_HUBS: Record<number, { toVnum: number; label: string }[]> = {
  4: [
    { toVnum: 100, label: 'SF General Hospital (Gravbus)' },
    { toVnum: 200, label: 'SF State University (Gravbus)' },
  ],
  100: [{ toVnum: 4, label: 'Gravbus Station (Gravbus)' }],
  200: [{ toVnum: 4, label: 'Gravbus Station (Gravbus)' }],
};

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

  for (const t of TRANSIT_HUBS[raw.v] ?? []) {
    const target = WORLD.rooms[String(t.toVnum)];
    if (target && !exits.some((e) => e.toVnum === t.toVnum)) {
      exits.push({
        dir: 'BUS',
        toVnum: t.toVnum,
        toName: t.label,
        toArea: target.a,
        isTransit: true,
      });
    }
  }

  const mobs: ResolvedCyberMob[] = [];
  for (const mv of raw.m ?? []) {
    const m = WORLD.mobs[String(mv)];
    if (!m) continue;
    mobs.push({ vnum: mv, name: m.n, roomLine: m.l, hp: m.hp });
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
  const walkExits = room.exits.filter((e) => !e.isTransit);
  const transitExits = room.exits.filter((e) => e.isTransit);

  const exitsLine =
    walkExits
      .map((e) => `(${e.dir}) ${e.toName}${e.keyword ? ` [${e.keyword}]` : ''}`)
      .join(' · ') || 'None';

  const parts: string[] = [
    `${room.name}  [${room.area} · #${room.vnum}]`,
    room.desc,
    `[Exits: ${exitsLine}]`,
  ];

  if (transitExits.length > 0) {
    parts.push(`[Gravbus Transit: ${transitExits.map((e) => e.toName).join(' · ')}]`);
  }

  if (room.objs.length > 0) {
    parts.push(room.objs.map((o) => `• ${o.groundLine}`).join('\n'));
  }

  if (room.mobs.length > 0) {
    parts.push(room.mobs.map((m) => `• ${m.roomLine}`).join('\n'));
  }

  return parts.join('\n\n');
}

export function getCyberMudSuggestions(room: ResolvedCyberRoom): string[] {
  const sugs: string[] = [];
  if (room.mobs.length > 0) sugs.push(`Talk to ${room.mobs[0].name}`);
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

  const stripped = lower.replace(/^(go|walk|move|head|step|travel|board|ride|take|enter)\s+(to\s+|the\s+)?/, '').trim();
  const dirCode = DIR_ALIASES[lower] ?? DIR_ALIASES[stripped];
  if (dirCode) {
    const matched = room.exits.find((e) => e.dir === dirCode);
    if (matched) return { type: 'move', exit: matched };
  }

  if (lower !== stripped || stripped.includes('bus') || stripped.includes('hospital') || stripped.includes('university')) {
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

  return `EXACT CYBERMUD ROOM (1-FOR-1 CANON — DO NOT INVENT FAKE EXITS OR CONTRADICT THIS ROOM):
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
      hasShop: false,
      exits: room.exits.filter((e) => !e.isTransit).map((e) => ({ dir: e.dir, toVnum: e.toVnum })),
    });

    if (depth >= 4) continue;
    for (const ex of room.exits) {
      if (ex.isTransit || placed.has(ex.toVnum)) continue;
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
