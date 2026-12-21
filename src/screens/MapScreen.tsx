import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { CampaignState, GenrePack } from '../types/game';
import {
  buildCyberMudLocalGrid,
  CYBERMUD_START_VNUM,
  CYBERMUD_TOTAL_ROOMS,
  getCyberMudRoom,
} from '../engine/cyberMudWorld';
import {
  buildMudLocalGrid,
  DBZ_MUD_START_VNUM,
  DBZ_MUD_TOTAL_ROOMS,
  getMudRoom,
} from '../engine/dbzMudWorld';
import {
  buildLuminariLocalGrid,
  getLuminariRoom,
  LUMINARI_START_VNUM,
  LUMINARI_TOTAL_ROOMS,
} from '../engine/luminariMudWorld';
import {
  createInitialPokemonState,
  getAllPokemonRooms,
  getPokemonRoom,
  getResolvedPokemonExits,
  POKEMON_TOTAL_ROOMS,
  POKEMON_TOTAL_SPECIES,
} from '../engine/pokemonMudEngine';
import {
  createInitialZoidsPlayerState,
  getAllZoidsRooms,
  getResolvedZoidsExits,
  getZoidsRoom,
  ZOIDS_TOTAL_ROOMS,
} from '../engine/zoidsMudEngine';

export function MapScreen({
  campaign,
  genre,
  onTravel,
  onMudCommand,
}: {
  campaign: CampaignState;
  genre: GenrePack;
  onTravel: (locationId: string) => void;
  onMudCommand?: (cmd: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(campaign.currentLocationId);
  const [selectedMudVnum, setSelectedMudVnum] = useState<number>(
    campaign.genreId === 'dark_fantasy'
      ? campaign.fantasyState?.currentVnum ?? LUMINARI_START_VNUM
      : campaign.genreId === 'cyberpunk'
        ? campaign.cyberpunkState?.currentVnum ?? CYBERMUD_START_VNUM
        : campaign.dbzState?.currentVnum ?? DBZ_MUD_START_VNUM
  );
  const [selectedZoidsRoomId, setSelectedZoidsRoomId] = useState<string>(
    campaign.zoidsState?.mudState?.current_room_id ?? 'scrapwater_hangar'
  );
  const [selectedPokeRoomId, setSelectedPokeRoomId] = useState<string>(
    campaign.pokemonState?.current_room_id ?? 'pallet_town'
  );
  const theme = genre.theme;

  // 1-FOR-1 POKEMON KANTO & JOHTO MUD MAP
  if (campaign.genreId === 'pokemon_mud') {
    const pState = campaign.pokemonState ?? createInitialPokemonState();
    const regionRooms = getAllPokemonRooms().filter((r) => r.region === pState.region);
    const curRoom = getPokemonRoom(pState.current_room_id);
    const inspected = getPokemonRoom(
      regionRooms.some((r) => r.room_id === selectedPokeRoomId) ? selectedPokeRoomId : curRoom.room_id
    );
    const curExits = getResolvedPokemonExits(pState);
    const directExit = curExits.find((e) => e.toRoomId === inspected.room_id);

    const minX = Math.min(...regionRooms.map((r) => r.gx));
    const maxX = Math.max(...regionRooms.map((r) => r.gx));
    const minY = Math.min(...regionRooms.map((r) => r.gy));
    const maxY = Math.max(...regionRooms.map((r) => r.gy));
    const toSvg = (gx: number, gy: number) => ({
      x: 45 + ((gx - minX) / Math.max(1, maxX - minX)) * 250,
      y: 35 + ((gy - minY) / Math.max(1, maxY - minY)) * 225,
    });

    const drawn = new Set<string>();
    const edges: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (const r of regionRooms) {
      for (const ex of Object.values(r.exits)) {
        const other = regionRooms.find((o) => o.room_id === ex.to);
        if (!other) continue;
        const key = [r.room_id, other.room_id].sort().join(':');
        if (drawn.has(key)) continue;
        drawn.add(key);
        const p1 = toSvg(r.gx, r.gy);
        const p2 = toSvg(other.gx, other.gy);
        edges.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, key });
      }
    }

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>
              {pState.region} Region — PokéMap
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              Badges {pState.badges.length}/16 · Pokédex {pState.pokedex_caught.length}/{POKEMON_TOTAL_SPECIES} · {pState.visited_rooms.length}/{POKEMON_TOTAL_ROOMS} sites
            </Text>
          </View>
        </View>

        <View style={[styles.mapFrame, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Svg width="100%" height={290} viewBox="0 0 340 290">
            {edges.map((e) => (
              <Line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={theme.border} strokeWidth={2} />
            ))}
            {regionRooms.map((r) => {
              const p = toSvg(r.gx, r.gy);
              const isCur = r.room_id === curRoom.room_id;
              const isSel = r.room_id === inspected.room_id;
              const visited = pState.visited_rooms.includes(r.room_id);
              return (
                <React.Fragment key={r.room_id}>
                  <Circle
                    cx={p.x}
                    cy={p.y}
                    r={isCur ? 10 : 7.5}
                    fill={isCur ? theme.accent : visited ? theme.surfaceElevated : theme.bg}
                    stroke={isCur ? '#FFFFFF' : isSel ? theme.accent : r.boss ? theme.secondary : theme.border}
                    strokeWidth={isCur || isSel ? 2.4 : 1.4}
                    onPress={() => setSelectedPokeRoomId(r.room_id)}
                  />
                  <SvgText
                    x={p.x}
                    y={p.y + 16}
                    fill={isCur || isSel ? theme.text : theme.textMuted}
                    fontSize="7"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {r.name.length > 13 ? `${r.name.slice(0, 12)}…` : r.name}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        <ScrollView contentContainerStyle={styles.inspector}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800' }}>{inspected.name}</Text>
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>
                  {inspected.region} Region{inspected.boss?.badge ? ` · ${inspected.boss.badge}` : ''}
                </Text>
              </View>
              {inspected.room_id === curRoom.room_id && (
                <Text style={{ color: theme.success, fontSize: 11, fontWeight: '900' }}>YOU ARE HERE</Text>
              )}
            </View>
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19 }}>{inspected.description}</Text>
            {directExit && onMudCommand && (
              <Pressable
                onPress={() => onMudCommand(`(${directExit.dir}) ${directExit.label}`)}
                style={{
                  marginTop: 12,
                  backgroundColor: directExit.locked ? theme.surfaceElevated : theme.accent,
                  borderRadius: 10,
                  paddingVertical: 11,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: directExit.locked ? theme.danger : '#090B10', fontWeight: '900', fontSize: 13 }}>
                  {directExit.locked ? `LOCKED: ${directExit.lockReason}` : `Travel (${directExit.dir}) to ${directExit.label}`}
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  // 1-FOR-1 DETERMINISTIC ZOIDS MUD MAP (Evennia/Ranvier Room Graph)
  if (campaign.genreId === 'zoids') {
    const zState =
      campaign.zoidsState?.mudState ?? createInitialZoidsPlayerState(campaign.character.archetypeId);
    const allRooms = getAllZoidsRooms();
    const curRoom = getZoidsRoom(zState.current_room_id);
    const inspected = getZoidsRoom(selectedZoidsRoomId);
    const curExits = getResolvedZoidsExits(zState);
    const directExit = curExits.find((e) => e.toRoomId === inspected.room_id);

    const minX = Math.min(...allRooms.map((r) => r.gx));
    const maxX = Math.max(...allRooms.map((r) => r.gx));
    const minY = Math.min(...allRooms.map((r) => r.gy));
    const maxY = Math.max(...allRooms.map((r) => r.gy));
    const toSvg = (gx: number, gy: number) => ({
      x: 34 + ((gx - minX) / Math.max(1, maxX - minX)) * 272,
      y: 26 + ((gy - minY) / Math.max(1, maxY - minY)) * 240,
    });

    const drawn = new Set<string>();
    const edges: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (const r of allRooms) {
      for (const ex of Object.values(r.exits)) {
        const other = getZoidsRoom(ex.to);
        const key = [r.room_id, other.room_id].sort().join(':');
        if (drawn.has(key)) continue;
        drawn.add(key);
        const p1 = toSvg(r.gx, r.gy);
        const p2 = toSvg(other.gx, other.gy);
        edges.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, key });
      }
    }

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>
              Planet Zi — Deterministic MUD Map
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              Act {zState.act} · Rank {zState.pilot_rank} · {zState.visited_rooms.length}/{ZOIDS_TOTAL_ROOMS} rooms explored
            </Text>
          </View>
        </View>

        <View style={[styles.mapFrame, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Svg width="100%" height={290} viewBox="0 0 340 290">
            {edges.map((e) => (
              <Line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={theme.border} strokeWidth={2} />
            ))}
            {allRooms.map((r) => {
              const p = toSvg(r.gx, r.gy);
              const isCur = r.room_id === curRoom.room_id;
              const isSel = r.room_id === inspected.room_id;
              const visited = zState.visited_rooms.includes(r.room_id);
              return (
                <React.Fragment key={r.room_id}>
                  <Rect
                    x={p.x - 27}
                    y={p.y - 14}
                    width={54}
                    height={28}
                    rx={6}
                    fill={isCur ? theme.accent : visited ? theme.surfaceElevated : theme.bg}
                    stroke={isCur ? '#FFFFFF' : isSel ? theme.accent : r.act > zState.act ? theme.danger : theme.border}
                    strokeWidth={isCur || isSel ? 2.2 : 1.2}
                    onPress={() => setSelectedZoidsRoomId(r.room_id)}
                  />
                  <SvgText
                    x={p.x}
                    y={p.y - 1}
                    fill={isCur ? '#090B10' : theme.text}
                    fontSize="7"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {r.name.length > 11 ? `${r.name.slice(0, 10)}…` : r.name}
                  </SvgText>
                  <SvgText
                    x={p.x}
                    y={p.y + 9}
                    fill={isCur ? '#090B10' : theme.textMuted}
                    fontSize="6.5"
                    textAnchor="middle"
                  >
                    Act {r.act}
                    {r.entities.enemies.length ? ' ⚔' : ''}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        <ScrollView contentContainerStyle={styles.inspector}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800' }}>{inspected.name}</Text>
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>
                  {inspected.zone} · Act {inspected.act}
                </Text>
              </View>
              {inspected.room_id === curRoom.room_id && (
                <Text style={{ color: theme.success, fontSize: 11, fontWeight: '900' }}>YOU ARE HERE</Text>
              )}
            </View>
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19 }}>{inspected.description}</Text>
            {directExit && onMudCommand && (
              <Pressable
                onPress={() => onMudCommand(`(${directExit.dir}) ${directExit.label}`)}
                style={{
                  marginTop: 12,
                  backgroundColor: directExit.locked ? theme.surfaceElevated : theme.accent,
                  borderRadius: 10,
                  paddingVertical: 11,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: directExit.locked ? theme.danger : '#090B10', fontWeight: '900', fontSize: 13 }}>
                  {directExit.locked
                    ? `LOCKED: ${directExit.lockReason}`
                    : `Move (${directExit.dir}) to ${directExit.label}`}
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  // 1-FOR-1 MUD ROOM MAP (Dragon Ball Saga MUD, LuminariMUD Fantasy & cyberMUD)
  if (campaign.genreId === 'dbz_mud' || campaign.genreId === 'dark_fantasy' || campaign.genreId === 'cyberpunk') {
    const isLum = campaign.genreId === 'dark_fantasy';
    const isCyber = campaign.genreId === 'cyberpunk';
    const curVnum = isLum
      ? campaign.fantasyState?.currentVnum ?? LUMINARI_START_VNUM
      : isCyber
        ? campaign.cyberpunkState?.currentVnum ?? CYBERMUD_START_VNUM
        : campaign.dbzState?.currentVnum ?? DBZ_MUD_START_VNUM;
    const visitedList = isLum
      ? campaign.fantasyState?.visitedVnums ?? [curVnum]
      : isCyber
        ? campaign.cyberpunkState?.visitedVnums ?? [curVnum]
        : campaign.dbzState?.visitedVnums ?? [curVnum];
    const totalRooms = isLum ? LUMINARI_TOTAL_ROOMS : isCyber ? CYBERMUD_TOTAL_ROOMS : DBZ_MUD_TOTAL_ROOMS;

    const grid = isLum
      ? buildLuminariLocalGrid(curVnum, visitedList)
      : isCyber
        ? buildCyberMudLocalGrid(curVnum, visitedList)
        : buildMudLocalGrid(curVnum, visitedList);
    const nodeByVnum = new Map(grid.map((n) => [n.vnum, n]));
    const activeVnum = nodeByVnum.has(selectedMudVnum) ? selectedMudVnum : curVnum;

    const curRoom = isLum ? getLuminariRoom(curVnum) : isCyber ? getCyberMudRoom(curVnum) : getMudRoom(curVnum);
    const inspected = isLum ? getLuminariRoom(activeVnum) : isCyber ? getCyberMudRoom(activeVnum) : getMudRoom(activeVnum);
    const directExit = curRoom.exits.find((e) => e.toVnum === inspected.vnum);

    const toSvg = (gx: number, gy: number) => ({
      x: 170 + gx * 64,
      y: 150 + gy * 44,
    });

    const drawnEdges = new Set<string>();
    const mudEdges: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (const node of grid) {
      for (const ex of node.exits) {
        const other = nodeByVnum.get(ex.toVnum);
        if (!other) continue;
        const key = [node.vnum, other.vnum].sort((a, b) => a - b).join(':');
        if (drawnEdges.has(key)) continue;
        drawnEdges.add(key);
        const p1 = toSvg(node.gx, node.gy);
        const p2 = toSvg(other.gx, other.gy);
        mudEdges.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, key });
      }
    }

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>
              {curRoom.area} — MUD Map
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              Room #{curRoom.vnum} · {visitedList.length}/{totalRooms} rooms explored
            </Text>
          </View>
        </View>

        <View style={[styles.mapFrame, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Svg width="100%" height={300} viewBox="0 0 340 300">
            {mudEdges.map((e) => (
              <Line
                key={e.key}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke={theme.border}
                strokeWidth={2}
              />
            ))}
            {grid.map((node) => {
              const p = toSvg(node.gx, node.gy);
              const isSelected = node.vnum === inspected.vnum;
              const fill = node.isCurrent
                ? theme.accent
                : node.visited
                  ? theme.surfaceElevated
                  : theme.bg;
              const stroke = node.isCurrent
                ? '#FFFFFF'
                : isSelected
                  ? theme.accent
                  : node.hasShop
                    ? theme.secondary
                    : theme.border;
              return (
                <React.Fragment key={node.vnum}>
                  <Rect
                    x={p.x - 24}
                    y={p.y - 14}
                    width={48}
                    height={28}
                    rx={6}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={node.isCurrent || isSelected ? 2.2 : 1.2}
                    onPress={() => setSelectedMudVnum(node.vnum)}
                  />
                  <SvgText
                    x={p.x}
                    y={p.y - 1}
                    fill={node.isCurrent ? '#090B10' : theme.text}
                    fontSize="7.5"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {node.name.length > 10 ? `${node.name.slice(0, 9)}…` : node.name}
                  </SvgText>
                  <SvgText
                    x={p.x}
                    y={p.y + 9}
                    fill={node.isCurrent ? '#090B10' : theme.textMuted}
                    fontSize="7"
                    textAnchor="middle"
                  >
                    #{node.vnum}
                    {node.hasShop ? ' $' : node.hasMob ? ' •' : ''}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        <ScrollView contentContainerStyle={styles.inspector}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800' }}>
                  {inspected.name} (#{inspected.vnum})
                </Text>
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>
                  {inspected.area}
                </Text>
              </View>
              {inspected.vnum === curVnum && (
                <Text style={{ color: theme.success, fontSize: 11, fontWeight: '900' }}>YOU ARE HERE</Text>
              )}
            </View>
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19 }}>
              {inspected.desc}
            </Text>
            {inspected.mobs.length > 0 && (
              <View style={{ marginTop: 8, gap: 3 }}>
                <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800' }}>PRESENT HERE:</Text>
                {inspected.mobs.map((m) => (
                  <Text key={m.vnum} style={{ color: theme.text, fontSize: 12 }}>
                    • {m.roomLine} ({'pl' in m ? `PL ${m.pl.toLocaleString()}` : 'level' in m ? `Lv.${m.level}` : `HP ${m.hp}`})
                  </Text>
                ))}
              </View>
            )}
            {directExit && onMudCommand && (
              <Pressable
                onPress={() => onMudCommand(`(${directExit.dir}) ${directExit.toName}`)}
                style={{
                  marginTop: 12,
                  backgroundColor: theme.accent,
                  borderRadius: 10,
                  paddingVertical: 11,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#090B10', fontWeight: '900', fontSize: 13 }}>
                  Walk ({directExit.dir}) to {directExit.toName}
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }
  const selected =
    campaign.locations.find((l) => l.id === selectedId) ??
    campaign.locations.find((l) => l.id === campaign.currentLocationId) ??
    campaign.locations[0];

  const isHere = selected.id === campaign.currentLocationId;
  const npcsHere = campaign.npcs.filter((n) => n.locationId === selected.id && n.status !== 'dead');

  // Build unique edges
  const edges: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
  const seen = new Set<string>();
  for (const loc of campaign.locations) {
    for (const cid of loc.connectedIds) {
      const pair = [loc.id, cid].sort().join(':');
      if (seen.has(pair)) continue;
      const other = campaign.locations.find((l) => l.id === cid);
      if (other) {
        seen.add(pair);
        edges.push({ x1: loc.x * 3.4, y1: loc.y * 3.0, x2: other.x * 3.4, y2: other.y * 3.0, key: pair });
      }
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Dynamic Discovery Map</Text>
          <Text style={{ color: theme.textMuted, fontSize: 12 }}>
            {campaign.locations.length} Charted Nodes · Tap any site to inspect or travel
          </Text>
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: theme.accent }]} />
            <Text style={{ color: theme.textMuted, fontSize: 10 }}>Explored</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { borderWidth: 1.5, borderColor: theme.secondary }]} />
            <Text style={{ color: theme.textMuted, fontSize: 10 }}>Rumored</Text>
          </View>
        </View>
      </View>

      {/* Interactive SVG Map Canvas */}
      <View style={[styles.mapFrame, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Svg width="100%" height={300} viewBox="0 0 340 300">
          {edges.map((e) => (
            <Line
              key={e.key}
              x1={e.x1}
              y1={e.y1}
              x2={e.x2}
              y2={e.y2}
              stroke={theme.border}
              strokeWidth={2}
              strokeDasharray="4,4"
            />
          ))}

          {campaign.locations.map((loc) => {
            const cx = loc.x * 3.4;
            const cy = loc.y * 3.0;
            const current = loc.id === campaign.currentLocationId;
            const active = loc.id === selected.id;
            const fill =
              loc.state === 'explored'
                ? theme.accent
                : loc.state === 'discovered'
                  ? theme.surfaceElevated
                  : theme.bg;
            const stroke = current
              ? '#FFFFFF'
              : active
                ? theme.accent
                : loc.state === 'rumored'
                  ? theme.secondary
                  : theme.accent;

            return (
              <React.Fragment key={loc.id}>
                {current && (
                  <Circle
                    cx={cx}
                    cy={cy}
                    r={17}
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={2}
                    opacity={0.45}
                  />
                )}
                <Circle
                  cx={cx}
                  cy={cy}
                  r={current ? 11 : 9}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active || current ? 2.5 : 1.5}
                  strokeDasharray={loc.state === 'rumored' ? '3,2' : undefined}
                  onPress={() => setSelectedId(loc.id)}
                />
                <SvgText
                  x={cx}
                  y={cy + 21}
                  fill={active ? theme.text : theme.textMuted}
                  fontSize="9.5"
                  fontWeight={active || current ? '700' : '500'}
                  textAnchor="middle"
                >
                  {loc.name.length > 18 ? `${loc.name.slice(0, 16)}…` : loc.name}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      {/* Node Inspector */}
      <ScrollView contentContainerStyle={styles.inspector}>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.locName, { color: theme.text }]}>{selected.name}</Text>
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>
                {selected.locationType} · {selected.region} · {selected.state.toUpperCase()}
              </Text>
            </View>
            <View style={[styles.dangerPill, { backgroundColor: `${theme.danger}22`, borderColor: `${theme.danger}66` }]}>
              <Text style={{ color: theme.danger, fontSize: 11, fontWeight: '800' }}>
                Danger {selected.danger}/5
              </Text>
            </View>
          </View>

          <Text style={[styles.desc, { color: theme.textMuted }]}>{selected.description}</Text>

          {npcsHere.length > 0 && (
            <View style={styles.subSection}>
              <Text style={[styles.subTitle, { color: theme.text }]}>Known NPCs Here</Text>
              {npcsHere.map((n) => (
                <Text key={n.id} style={{ color: theme.textMuted, fontSize: 12 }}>
                  • {n.name} ({n.role}) — Disposition {n.disposition >= 0 ? `+${n.disposition}` : n.disposition}
                </Text>
              ))}
            </View>
          )}

          {selected.discoveredSecrets.length > 0 && (
            <View style={styles.subSection}>
              <Text style={[styles.subTitle, { color: theme.accent }]}>Uncovered Secrets</Text>
              {selected.discoveredSecrets.map((s, i) => (
                <Text key={i} style={{ color: theme.text, fontSize: 12 }}>
                  ✦ {s}
                </Text>
              ))}
            </View>
          )}

          {!isHere ? (
            <Pressable
              disabled={!!campaign.activeCombat}
              onPress={() => onTravel(selected.id)}
              style={[
                styles.travelBtn,
                { backgroundColor: campaign.activeCombat ? theme.border : theme.accent },
              ]}
            >
              <Ionicons name="navigate" size={16} color="#090B10" />
              <Text style={styles.travelBtnText}>
                {campaign.activeCombat ? 'Finish Combat First' : `Travel to ${selected.name}`}
              </Text>
            </Pressable>
          ) : (
            <View style={[styles.hereBanner, { backgroundColor: theme.accentSoft }]}>
              <Ionicons name="location" size={15} color={theme.accent} />
              <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 12 }}>
                You are currently here
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    padding: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '800' },
  legend: { gap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  mapFrame: {
    margin: 12,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  inspector: { paddingHorizontal: 12, paddingBottom: 24 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  locName: { fontSize: 17, fontWeight: '800' },
  dangerPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  desc: { fontSize: 13, lineHeight: 19 },
  subSection: { gap: 4, marginTop: 2 },
  subTitle: { fontSize: 12, fontWeight: '800' },
  travelBtn: {
    marginTop: 4,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  travelBtnText: { color: '#090B10', fontSize: 14, fontWeight: '900' },
  hereBanner: {
    marginTop: 4,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
});
