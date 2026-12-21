import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CampaignState, DiceRollResult, GenrePack } from '../types/game';
import { DiscoveryBadgeChip, ResourceBar } from '../components/ResourceBar';
import { getDndTierName, getEffectiveDbzPowerLevel } from '../engine/genreModules';
import { CYBERMUD_START_VNUM, CYBERMUD_TOTAL_ROOMS, getCyberMudRoom } from '../engine/cyberMudWorld';
import { DBZ_MUD_START_VNUM, DBZ_MUD_TOTAL_ROOMS, getMudRoom } from '../engine/dbzMudWorld';
import { getLuminariRoom, LUMINARI_START_VNUM, LUMINARI_TOTAL_ROOMS } from '../engine/luminariMudWorld';
import {
  createInitialPokemonState,
  getPokemonRoom,
  getResolvedPokemonExits,
  POKEMON_TOTAL_ROOMS,
  POKEMON_TOTAL_SPECIES,
} from '../engine/pokemonMudEngine';
import {
  createInitialZoidsPlayerState,
  getResolvedZoidsExits,
  getZoidsChassis,
  getZoidsRoom,
  ZOIDS_TOTAL_ROOMS,
} from '../engine/zoidsMudEngine';
import { getCompassDirection } from '../engine/worldBlueprints';

function RollCard({ roll, theme }: { roll: DiceRollResult; theme: GenrePack['theme'] }) {
  const outcomeColors: Record<DiceRollResult['outcome'], string> = {
    crit_success: '#FDE047',
    success: '#4ADE80',
    partial: '#FBBF24',
    failure: '#FB7185',
    crit_failure: '#EF4444',
  };
  const outcomeLabels: Record<DiceRollResult['outcome'], string> = {
    crit_success: 'CRITICAL SUCCESS',
    success: 'SUCCESS',
    partial: 'PARTIAL / TWIST',
    failure: 'FAILURE',
    crit_failure: 'CRITICAL FAILURE',
  };
  const color = outcomeColors[roll.outcome];

  return (
    <View style={[styles.rollBox, { backgroundColor: theme.bg, borderColor: `${color}55` }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name="dice-outline" size={14} color={color} />
        <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>
          {roll.statLabel} ({roll.formula})
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: theme.textMuted, fontSize: 11 }}>
          d20:{roll.keptRoll} → <Text style={{ color: theme.text, fontWeight: '800' }}>{roll.total}</Text> vs DC {roll.difficulty}
        </Text>
        <Text style={{ color, fontSize: 10, fontWeight: '900' }}>{outcomeLabels[roll.outcome]}</Text>
      </View>
    </View>
  );
}

export function PlayScreen({
  campaign,
  genre,
  busy,
  statusBanner,
  onSendAction,
  onTravel,
  onRest,
  onOpenDice,
  onOpenCombat,
  onBackHome,
}: {
  campaign: CampaignState;
  genre: GenrePack;
  busy: boolean;
  statusBanner?: string | null;
  onSendAction: (action: string) => void;
  onTravel: (locationId: string) => void;
  onRest: () => void;
  onOpenDice: () => void;
  onOpenCombat: () => void;
  onBackHome: () => void;
}) {
  const [input, setInput] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [keyboardPad, setKeyboardPad] = useState(0);
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      if (Platform.OS === 'android') {
        setKeyboardPad(e.endCoordinates?.height ? Math.max(0, e.endCoordinates.height) : 0);
      }
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardPad(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);
  const theme = genre.theme;
  const char = campaign.character;
  const currentLoc =
    campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];
  const dbzMudRoom =
    campaign.genreId === 'dbz_mud'
      ? getMudRoom(campaign.dbzState?.currentVnum ?? DBZ_MUD_START_VNUM)
      : null;
  const lumMudRoom =
    campaign.genreId === 'dark_fantasy'
      ? getLuminariRoom(campaign.fantasyState?.currentVnum ?? LUMINARI_START_VNUM)
      : null;
  const zoidsMudState =
    campaign.genreId === 'zoids'
      ? campaign.zoidsState?.mudState ?? createInitialZoidsPlayerState(campaign.character.archetypeId)
      : null;
  const zoidsMudRoom = zoidsMudState ? getZoidsRoom(zoidsMudState.current_room_id) : null;
  const zoidsChassis = zoidsMudState ? getZoidsChassis(zoidsMudState.active_zoid_id) : null;
  const cyberMudRoom =
    campaign.genreId === 'cyberpunk'
      ? getCyberMudRoom(campaign.cyberpunkState?.currentVnum ?? CYBERMUD_START_VNUM)
      : null;
  const pokeState =
    campaign.genreId === 'pokemon_mud'
      ? campaign.pokemonState ?? createInitialPokemonState()
      : null;
  const pokeRoom = pokeState ? getPokemonRoom(pokeState.current_room_id) : null;
  const activeMudMeta = dbzMudRoom
    ? {
        name: dbzMudRoom.name,
        area: dbzMudRoom.area,
        vnum: `#${dbzMudRoom.vnum}`,
        visitedCount: campaign.dbzState?.visitedVnums?.length ?? 1,
        totalRooms: DBZ_MUD_TOTAL_ROOMS,
        exits: dbzMudRoom.exits.map((e) => ({
          dir: e.dir,
          toVnum: String(e.toVnum),
          toName: e.toName,
          keyword: e.keyword,
          isSpecial: Boolean(e.isShuttle),
        })),
      }
    : lumMudRoom
      ? {
          name: lumMudRoom.name,
          area: lumMudRoom.area,
          vnum: `#${lumMudRoom.vnum}`,
          visitedCount: campaign.fantasyState?.visitedVnums?.length ?? 1,
          totalRooms: LUMINARI_TOTAL_ROOMS,
          exits: lumMudRoom.exits.map((e) => ({
            dir: e.dir,
            toVnum: String(e.toVnum),
            toName: e.toName,
            keyword: e.keyword,
            isSpecial: Boolean(e.isPortal),
          })),
        }
      : zoidsMudState && zoidsMudRoom
        ? {
            name: zoidsMudRoom.name,
            area: zoidsMudRoom.zone,
            vnum: `Act ${zoidsMudState.act}`,
            visitedCount: zoidsMudState.visited_rooms.length,
            totalRooms: ZOIDS_TOTAL_ROOMS,
            exits: zoidsMudState.active_battle
              ? []
              : getResolvedZoidsExits(zoidsMudState).map((e) => ({
                  dir: e.dir,
                  toVnum: e.toRoomId,
                  toName: e.locked ? `${e.label} [LOCKED]` : e.label,
                  keyword: undefined,
                  isSpecial: e.locked,
                })),
          }
        : cyberMudRoom
          ? {
              name: cyberMudRoom.name,
              area: cyberMudRoom.area,
              vnum: `#${cyberMudRoom.vnum}`,
              visitedCount: campaign.cyberpunkState?.visitedVnums?.length ?? 1,
              totalRooms: CYBERMUD_TOTAL_ROOMS,
              exits: cyberMudRoom.exits.map((e) => ({
                dir: e.dir,
                toVnum: String(e.toVnum),
                toName: e.toName,
                keyword: e.keyword,
                isSpecial: Boolean(e.isTransit),
              })),
            }
          : pokeState && pokeRoom
            ? {
                name: pokeRoom.name,
                area: pokeRoom.region,
                vnum: `${pokeState.badges.length}/16 Badges`,
                visitedCount: pokeState.visited_rooms.length,
                totalRooms: POKEMON_TOTAL_ROOMS,
                exits: pokeState.active_battle
                  ? []
                  : getResolvedPokemonExits(pokeState).map((e) => ({
                      dir: e.dir,
                      toVnum: e.toRoomId,
                      toName: e.locked ? `${e.label} [LOCKED]` : e.label,
                      keyword: undefined,
                      isSpecial: e.locked,
                    })),
              }
            : null;
  const connectedExits = currentLoc.connectedIds
    .map((id) => campaign.locations.find((l) => l.id === id))
    .filter((l): l is NonNullable<typeof l> => Boolean(l));

  const latestGm = [...campaign.chronicle].reverse().find((e) => e.role === 'gm');
  const suggestions = latestGm?.suggestedActions ?? [
    `Inspect ${currentLoc.name} closely`,
    `Look for locals and rumors`,
    `Search for hidden loot or paths`,
  ];

  const submit = (text?: string) => {
    const val = (text ?? input).trim();
    if (!val || busy) return;
    if (!text) setInput('');
    setPendingAction(val);
    onSendAction(val);
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: theme.bg, paddingBottom: Platform.OS === 'android' ? keyboardPad : 0 },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      {/* Top HUD */}
      <View style={[styles.hud, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.hudTop}>
          <Pressable onPress={onBackHome} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="home-outline" size={18} color={theme.textMuted} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.locTitle, { color: theme.text }]} numberOfLines={1}>
              {activeMudMeta ? activeMudMeta.name : currentLoc.name}
            </Text>
            <Text style={[styles.locMeta, { color: theme.textMuted }]} numberOfLines={1}>
              {activeMudMeta
                ? `${activeMudMeta.area} · ${activeMudMeta.vnum} · ${activeMudMeta.visitedCount}/${activeMudMeta.totalRooms} rooms · ${char.currency} ${genre.currencyName}`
                : `Day ${campaign.day} · ${campaign.timeOfDay} · Turn ${campaign.turn} · ${char.currency} ${genre.currencyName}`}
            </Text>
          </View>
          <Pressable
            onPress={onRest}
            disabled={busy || !!campaign.activeCombat}
            style={[styles.miniPill, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
          >
            <Ionicons name="bed-outline" size={14} color={theme.accent} />
            <Text style={[styles.miniPillText, { color: theme.text }]}>Rest</Text>
          </Pressable>
          <Pressable
            onPress={onOpenDice}
            style={[styles.miniPill, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}66` }]}
          >
            <Ionicons name="dice" size={14} color={theme.accent} />
          </Pressable>
        </View>

        <View style={styles.barsRow}>
          <ResourceBar
            label={genre.resources[0].shortLabel}
            value={char.vitality}
            max={char.maxVitality}
            color={genre.resources[0].color}
            theme={theme}
            compact
          />
          <ResourceBar
            label={genre.resources[1].shortLabel}
            value={char.energy}
            max={char.maxEnergy}
            color={genre.resources[1].color}
            theme={theme}
            compact
          />
          <ResourceBar
            label={genre.resources[2].shortLabel}
            value={char.signature}
            max={char.maxSignature}
            color={genre.resources[2].color}
            theme={theme}
            compact
          />
        </View>

        {campaign.fantasyState && (
          <View style={[styles.moduleStrip, { backgroundColor: theme.bg, borderColor: `${theme.accent}55` }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                TIER {campaign.fantasyState.tierOfPlay} ({getDndTierName(campaign.fantasyState.tierOfPlay)}) · Prof +{campaign.fantasyState.proficiencyBonus}
              </Text>
              <Text style={{ color: campaign.fantasyState.inspiration ? theme.accent : theme.textMuted, fontSize: 11, fontWeight: '800' }}>
                HD: {campaign.fantasyState.hitDiceRemaining}/{campaign.character.level} · {campaign.fantasyState.inspiration ? '★ Inspired' : 'No Insp.'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('look')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.text }]}>Look</Text>
              </Pressable>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('scan')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.secondary }]}>Scan</Text>
              </Pressable>
              {lumMudRoom?.mobs.some((m) => m.isShopkeeper) ? (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('list')}
                  style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.accent }]}>Shop</Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('Take a Short Rest and spend a Hit Die')}
                  style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.success }]}>Short Rest</Text>
                </Pressable>
              )}
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Take a Long Rest to recover HP and Spell Slots')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.secondary }]}>Long Rest</Text>
              </Pressable>
            </View>
          </View>
        )}

        {campaign.cyberpunkState && (
          <View style={[styles.moduleStrip, { backgroundColor: theme.bg, borderColor: `${theme.accent}55` }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                {campaign.cyberpunkState.roleAbilityName} Rk.{campaign.cyberpunkState.roleAbilityRank} · SP {campaign.cyberpunkState.armorSp}/{campaign.cyberpunkState.maxArmorSp} · Rep {campaign.cyberpunkState.reputation}
              </Text>
              <Text style={{ color: campaign.cyberpunkState.humanity < 20 ? theme.danger : theme.secondary, fontSize: 11, fontWeight: '800' }}>
                HUM {campaign.cyberpunkState.humanity}/{campaign.cyberpunkState.maxHumanity} · LUCK {campaign.cyberpunkState.luck}/{campaign.cyberpunkState.maxLuck}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Hit the Night Market and work Fixer contacts')}
                style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
              >
                <Text style={[styles.modBtnText, { color: theme.accent }]}>Night Mkt</Text>
              </Pressable>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Jack into a local NET Architecture Access Point')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.secondary }]}>NET Dive</Text>
              </Pressable>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Visit Ripperdoc and Tech to repair Armorjack and run Therapy')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.success }]}>Repair/Doc</Text>
              </Pressable>
              {campaign.cyberpunkState.luck > 0 && (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('Spend 1 Luck Point for an edge')}
                  style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.warning }]}>Luck</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {campaign.superheroState && (
          <View style={[styles.moduleStrip, { backgroundColor: theme.bg, borderColor: `${theme.accent}55` }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                PL {campaign.superheroState.powerLevel} ({campaign.superheroState.powerPoints} PP) · ★ Hero Pts: {campaign.superheroState.heroPoints}
              </Text>
              <Text style={{ color: campaign.superheroState.fatigued ? theme.danger : theme.secondary, fontSize: 11, fontWeight: '800' }}>
                {campaign.superheroState.fatigued
                  ? `FATIGUED · Bruises -${campaign.superheroState.bruises}`
                  : `Bruises -${campaign.superheroState.bruises} · ${campaign.superheroState.complication}`}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              {campaign.superheroState.heroPoints > 0 && (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('Spend 1 Hero Point for a heroic surge')}
                  style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.accent }]}>Hero Pt</Text>
                </Pressable>
              )}
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Use Extra Effort to create a Power Stunt')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.warning }]}>Extra Effort</Text>
              </Pressable>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Patrol and scan Crime Computer for villain activity')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.secondary }]}>Patrol</Text>
              </Pressable>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Take a Recover action to clear Fatigue and Bruises')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.success }]}>Recover</Text>
              </Pressable>
            </View>
          </View>
        )}

        {campaign.genreId === 'dbz_mud' && campaign.dbzState && (
          <View style={[styles.moduleStrip, { backgroundColor: theme.bg, borderColor: theme.accent }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: theme.accent, fontSize: 13, fontWeight: '900' }}>
                ⚡ POWER LEVEL: {getEffectiveDbzPowerLevel(campaign).toLocaleString()} ({campaign.dbzState.activeForm})
              </Text>
              <Text style={{ color: theme.secondary, fontSize: 11, fontWeight: '800' }}>
                🐉 {campaign.dbzState.dragonBallsFound.length}/7 · {campaign.dbzState.gravitySetting}x G
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('look')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.text }]}>Look</Text>
              </Pressable>
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('sense')}
                style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.modBtnText, { color: theme.secondary }]}>Sense</Text>
              </Pressable>
              {dbzMudRoom?.mobs.some((m) => m.isShopkeeper) ? (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('list')}
                  style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.accent }]}>Shop</Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('Train in Gravity Chamber')}
                  style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.text }]}>Train</Text>
                </Pressable>
              )}
              <Pressable
                disabled={busy || !!campaign.activeCombat}
                onPress={() => submit('Transform and power up')}
                style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
              >
                <Text style={[styles.modBtnText, { color: theme.accent }]}>Power Up</Text>
              </Pressable>
              {campaign.dbzState.dragonBallsFound.length >= 7 && (
                <Pressable
                  disabled={busy || !!campaign.activeCombat}
                  onPress={() => submit('Summon Eternal Dragon for a Wish')}
                  style={[styles.modBtn, { backgroundColor: theme.accent, borderColor: theme.accent }]}
                >
                  <Text style={[styles.modBtnText, { color: '#090B10' }]}>WISH!</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {campaign.zoidsState && zoidsMudState && zoidsChassis && (
          <View style={[styles.moduleStrip, { backgroundColor: theme.bg, borderColor: `${theme.accent}55` }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                ACT {zoidsMudState.act} · RANK {zoidsMudState.pilot_rank} ({zoidsMudState.rank_points} Pts)
                {zoidsMudState.debt_remaining > 0
                  ? ` · DEBT: ${zoidsMudState.debt_remaining.toLocaleString()} Cr`
                  : ' · DEBT PAID'}
              </Text>
              <Text style={{ color: theme.secondary, fontSize: 11, fontWeight: '800' }}>
                {zoidsChassis.name} · ARM {zoidsChassis.armor} · SPD {zoidsChassis.speed}
              </Text>
            </View>
            {zoidsMudState.active_battle ? (
              <View style={{ gap: 6, marginTop: 6 }}>
                <Text style={{ color: theme.danger, fontSize: 11, fontWeight: '900' }}>
                  VS {zoidsMudState.active_battle.enemyName} · HP {zoidsMudState.active_battle.enemyHp}/{zoidsMudState.active_battle.enemyMaxHp} · RANGE: {zoidsMudState.active_battle.range.toUpperCase()}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {zoidsChassis.weapons.map((w) => (
                    <Pressable
                      key={w.id}
                      disabled={busy}
                      onPress={() => submit(`fire ${w.name}`)}
                      style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                    >
                      <Text style={[styles.modBtnText, { color: theme.accent }]}>
                        {w.name} ({w.range}/{w.en_cost}EN)
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('advance')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.text }]}>Advance</Text>
                  </Pressable>
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('retreat')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.text }]}>Retreat</Text>
                  </Pressable>
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('defend')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.success }]}>Defend (+EN)</Text>
                  </Pressable>
                </ScrollView>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                <Pressable
                  disabled={busy}
                  onPress={() => submit('look')}
                  style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.text }]}>Look</Text>
                </Pressable>
                <Pressable
                  disabled={busy}
                  onPress={() => submit('quests')}
                  style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.accent }]}>Quests</Text>
                </Pressable>
                {zoidsMudRoom?.services.includes('repair') && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('repair')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.success }]}>Repair</Text>
                  </Pressable>
                )}
                {zoidsMudRoom?.services.includes('swap_zoid') && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('swap zoid')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.secondary }]}>Swap Zoid</Text>
                  </Pressable>
                )}
                {zoidsMudRoom?.services.includes('sell_salvage') && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('sell salvage')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.success }]}>Sell Salvage</Text>
                  </Pressable>
                )}
                {zoidsMudRoom?.entities.enemies.length ? (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('fight')}
                    style={[styles.modBtn, { backgroundColor: `${theme.danger}25`, borderColor: theme.danger }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.danger }]}>Fight!</Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </View>
        )}

        {campaign.genreId === 'pokemon_mud' && pokeState && pokeRoom && (
          <View style={[styles.moduleStrip, { backgroundColor: theme.bg, borderColor: `${theme.accent}55` }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                {pokeState.region.toUpperCase()} · BADGES {pokeState.badges.length}/16 · DEX {pokeState.pokedex_caught.length}/{POKEMON_TOTAL_SPECIES}
              </Text>
              <Text style={{ color: theme.secondary, fontSize: 11, fontWeight: '800' }}>
                {pokeState.party[0]
                  ? `${pokeState.party[0].name} Lv.${pokeState.party[0].level} (${pokeState.party[0].hp}/${pokeState.party[0].maxHp})`
                  : 'No Starter Yet'}
              </Text>
            </View>
            {pokeState.active_battle ? (
              <View style={{ gap: 6, marginTop: 6 }}>
                <Text style={{ color: theme.danger, fontSize: 11, fontWeight: '900' }}>
                  VS {pokeState.active_battle.enemyTeam[pokeState.active_battle.enemyIndex].name} Lv.{pokeState.active_battle.enemyTeam[pokeState.active_battle.enemyIndex].level} · HP {pokeState.active_battle.enemyTeam[pokeState.active_battle.enemyIndex].hp}/{pokeState.active_battle.enemyTeam[pokeState.active_battle.enemyIndex].maxHp}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {(pokeState.party[pokeState.active_battle.activePartyIndex]?.moves ?? []).map((mv, idx) => (
                    <Pressable
                      key={idx}
                      disabled={busy}
                      onPress={() => submit(`attack ${mv.name}`)}
                      style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                    >
                      <Text style={[styles.modBtnText, { color: theme.accent }]}>
                        {mv.name} ({mv.type})
                      </Text>
                    </Pressable>
                  ))}
                  {pokeState.active_battle.kind === 'wild' && (
                    <Pressable
                      disabled={busy}
                      onPress={() => submit('catch')}
                      style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.secondary }]}
                    >
                      <Text style={[styles.modBtnText, { color: theme.secondary }]}>Catch</Text>
                    </Pressable>
                  )}
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('potion')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.success }]}>Potion</Text>
                  </Pressable>
                </ScrollView>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                {pokeRoom.wild.length > 0 && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('search')}
                    style={[styles.modBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.accent }]}>Tall Grass</Text>
                  </Pressable>
                )}
                {pokeRoom.boss && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('challenge')}
                    style={[styles.modBtn, { backgroundColor: `${theme.danger}25`, borderColor: theme.danger }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.danger }]}>Gym / Boss</Text>
                  </Pressable>
                )}
                {pokeRoom.services.includes('heal') && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('heal')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.success }]}>Heal</Text>
                  </Pressable>
                )}
                {pokeRoom.services.includes('shop') && (
                  <Pressable
                    disabled={busy}
                    onPress={() => submit('shop')}
                    style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={[styles.modBtnText, { color: theme.secondary }]}>Mart</Text>
                  </Pressable>
                )}
                <Pressable
                  disabled={busy}
                  onPress={() => submit('party')}
                  style={[styles.modBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <Text style={[styles.modBtnText, { color: theme.text }]}>Party</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {campaign.activeCombat && (
          <Pressable
            onPress={onOpenCombat}
            style={[styles.combatBanner, { backgroundColor: `${theme.danger}25`, borderColor: theme.danger }]}
          >
            <Ionicons name="flash" size={16} color={theme.danger} />
            <Text style={{ color: theme.danger, fontWeight: '900', fontSize: 12, flex: 1 }}>
              COMBAT ACTIVE — Round {campaign.activeCombat.round} (Tap to engage)
            </Text>
            <Ionicons name="chevron-forward" size={16} color={theme.danger} />
          </Pressable>
        )}

        {statusBanner ? (
          <Text style={{ color: theme.warning, fontSize: 11, marginTop: 4 }}>{statusBanner}</Text>
        ) : null}
      </View>

      {/* Chronicle Feed */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={styles.feed}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {campaign.chronicle.map((entry) => {
          if (entry.role === 'player') {
            return (
              <View key={entry.id} style={styles.playerWrap}>
                <View style={[styles.playerBubble, { backgroundColor: theme.accent }]}>
                  <Text style={styles.playerText}>{entry.text}</Text>
                </View>
              </View>
            );
          }

          return (
            <View
              key={entry.id}
              style={[
                styles.gmCard,
                {
                  backgroundColor: entry.role === 'system' ? theme.bg : theme.surface,
                  borderColor: entry.role === 'system' ? theme.border : `${theme.accent}33`,
                },
              ]}
            >
              <View style={styles.gmHeader}>
                <Text style={[styles.gmTag, { color: theme.accent }]}>
                  {entry.role === 'system' ? 'WORLD EVENT' : 'DUNGEON MASTER'}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 10 }}>
                  Day {entry.day} · T{entry.turn}
                </Text>
              </View>

              {entry.roll && <RollCard roll={entry.roll} theme={theme} />}

              <Text style={[styles.gmText, { color: theme.text }]}>{entry.text}</Text>

              {entry.badges && entry.badges.length > 0 && (
                <View style={styles.badgeWrap}>
                  {entry.badges.map((b, idx) => (
                    <DiscoveryBadgeChip key={idx} badge={b} />
                  ))}
                </View>
              )}
            </View>
          );
        })}

        {/* CLEAR, HIGH-CONTRAST VERTICAL DECISION CARDS RIGHT IN THE STORY */}
        {!busy && !campaign.activeCombat && suggestions.length > 0 && (
          <View style={[styles.choicesBox, { backgroundColor: theme.surface, borderColor: `${theme.accent}66` }]}>
            <Text style={[styles.choicesHeader, { color: theme.accent }]}>
              IDEAS (TAP ONE OR TYPE YOUR OWN BELOW)
            </Text>
            {suggestions.map((sug, i) => (
              <Pressable
                key={i}
                onPress={() => submit(sug)}
                style={[
                  styles.choiceCard,
                  { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
                ]}
              >
                <View style={[styles.choiceNum, { backgroundColor: theme.accentSoft }]}>
                  <Text style={{ color: theme.accent, fontWeight: '900', fontSize: 12 }}>
                    {i + 1}
                  </Text>
                </View>
                <Text style={[styles.choiceCardText, { color: theme.text }]}>{sug}</Text>
                <Ionicons name="chevron-forward" size={16} color={theme.accent} />
              </Pressable>
            ))}
          </View>
        )}

        {busy && pendingAction && (
          <View style={styles.playerWrap}>
            <View style={[styles.playerBubble, { backgroundColor: theme.accent, opacity: 0.9 }]}>
              <Text style={styles.playerText}>{pendingAction}</Text>
            </View>
          </View>
        )}

        {busy && (
          <View style={[styles.thinkingBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <ActivityIndicator size="small" color={theme.accent} />
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              The DM is rolling & writing the next scene...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Directional Exits & Free-Text Action Input */}
      <View style={[styles.inputArea, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {!campaign.activeCombat && activeMudMeta && activeMudMeta.exits.length > 0 && (
          <View style={{ gap: 4 }}>
            <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>
              MUD EXITS · {activeMudMeta.area.toUpperCase()} ({activeMudMeta.vnum})
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {activeMudMeta.exits.map((ex, idx) => (
                <Pressable
                  key={`${ex.dir}-${ex.toVnum}-${idx}`}
                  disabled={busy}
                  onPress={() => submit(`(${ex.dir}) ${ex.toName}`)}
                  style={[
                    styles.exitChip,
                    {
                      backgroundColor: ex.isSpecial ? theme.accentSoft : theme.bg,
                      borderColor: ex.isSpecial ? theme.secondary : `${theme.accent}77`,
                    },
                  ]}
                >
                  <Text style={{ color: ex.isSpecial ? theme.secondary : theme.accent, fontSize: 11, fontWeight: '900' }}>
                    ({ex.dir})
                  </Text>
                  <Text style={{ color: theme.text, fontSize: 11.5, fontWeight: '700' }} numberOfLines={1}>
                    {ex.toName}
                    {ex.keyword ? ` [${ex.keyword}]` : ''}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {!campaign.activeCombat && !activeMudMeta && connectedExits.length > 0 && (
          <View style={{ gap: 4 }}>
            <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>
              TRAVEL EXITS
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {connectedExits.map((dest) => {
                const dir = getCompassDirection(currentLoc, dest);
                return (
                  <Pressable
                    key={dest.id}
                    disabled={busy}
                    onPress={() => onTravel(dest.id)}
                    style={[
                      styles.exitChip,
                      { backgroundColor: theme.bg, borderColor: `${theme.accent}77` },
                    ]}
                  >
                    <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                      ({dir})
                    </Text>
                    <Text style={{ color: theme.text, fontSize: 11.5, fontWeight: '700' }} numberOfLines={1}>
                      {dest.name}
                    </Text>
                    {dest.state === 'rumored' && (
                      <Text style={{ color: theme.secondary, fontSize: 10, fontWeight: '800' }}>?</Text>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={
              campaign.activeCombat
                ? 'Tap Combat banner above to fight...'
                : 'Type what you say or do...'
            }
            placeholderTextColor={theme.textMuted}
            editable={!busy && !campaign.activeCombat}
            onSubmitEditing={() => submit()}
            returnKeyType="send"
            style={[
              styles.textInput,
              { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
            ]}
          />
          <Pressable
            onPress={() => submit()}
            disabled={busy || !input.trim() || !!campaign.activeCombat}
            style={[
              styles.sendBtn,
              {
                backgroundColor:
                  !busy && input.trim() && !campaign.activeCombat ? theme.accent : theme.border,
              },
            ]}
          >
            <Ionicons name="send" size={16} color="#090B10" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hud: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  hudTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 4 },
  locTitle: { fontSize: 15, fontWeight: '800' },
  locMeta: { fontSize: 11 },
  miniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  miniPillText: { fontSize: 11, fontWeight: '700' },
  barsRow: { flexDirection: 'row', gap: 10 },
  moduleStrip: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  modBtn: {
    flex: 1,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  modBtnText: { fontSize: 11, fontWeight: '800' },
  combatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  feed: { padding: 14, gap: 12, paddingBottom: 20 },
  playerWrap: { alignItems: 'flex-end' },
  playerBubble: {
    maxWidth: '84%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderBottomRightRadius: 4,
  },
  playerText: { color: '#090B10', fontSize: 14, fontWeight: '700', lineHeight: 20 },
  gmCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  gmHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gmTag: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  gmText: { fontSize: 14.5, lineHeight: 22 },
  rollBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 3,
  },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  choicesBox: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 12,
    gap: 8,
  },
  choicesHeader: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 2,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 11,
  },
  choiceNum: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceCardText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  thinkingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  inputArea: {
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  chipRow: { gap: 8, paddingRight: 10 },
  exitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    maxWidth: 210,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 230,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
