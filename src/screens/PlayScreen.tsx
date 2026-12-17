import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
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
  onRest: () => void;
  onOpenDice: () => void;
  onOpenCombat: () => void;
  onBackHome: () => void;
}) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<any>(null);
  const theme = genre.theme;
  const char = campaign.character;
  const currentLoc =
    campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];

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
    onSendAction(val);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      {/* Top HUD */}
      <View style={[styles.hud, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.hudTop}>
          <Pressable onPress={onBackHome} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="home-outline" size={18} color={theme.textMuted} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.locTitle, { color: theme.text }]} numberOfLines={1}>
              {currentLoc.name}
            </Text>
            <Text style={[styles.locMeta, { color: theme.textMuted }]}>
              Day {campaign.day} · {campaign.timeOfDay} · Turn {campaign.turn} · {char.currency} {genre.currencyName}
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
                  {entry.role === 'system' ? 'WORLD EVENT' : 'GAME MASTER'}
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

        {busy && (
          <View style={[styles.thinkingBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <ActivityIndicator size="small" color={theme.accent} />
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              The world shifts in response...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Quick Suggestions + Action Input */}
      <View style={[styles.inputArea, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {!campaign.activeCombat && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {suggestions.map((sug, i) => (
              <Pressable
                key={i}
                disabled={busy}
                onPress={() => submit(sug)}
                style={[styles.chip, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.chipText, { color: theme.text }]} numberOfLines={1}>
                  {sug}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={
              campaign.activeCombat
                ? 'Tap Combat banner above to fight...'
                : 'Do anything... (talk, steal, explore, cast)'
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
