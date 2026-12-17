import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CampaignState, GenrePack } from '../types/game';

type CodexTab = 'npcs' | 'quests' | 'factions' | 'clocks' | 'lore';

export function CodexScreen({
  campaign,
  genre,
}: {
  campaign: CampaignState;
  genre: GenrePack;
}) {
  const [tab, setTab] = useState<CodexTab>('npcs');
  const theme = genre.theme;

  const tabs: { id: CodexTab; label: string }[] = [
    { id: 'npcs', label: `NPCs (${campaign.npcs.length})` },
    { id: 'quests', label: `Quests (${campaign.quests.length})` },
    { id: 'factions', label: `Factions` },
    { id: 'clocks', label: `Clocks` },
    { id: 'lore', label: `Lore (${campaign.lore.length})` },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.title, { color: theme.text }]}>World Codex & Memory Graph</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
          {tabs.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[
                styles.tabBtn,
                { backgroundColor: tab === t.id ? theme.accent : theme.surfaceElevated },
              ]}
            >
              <Text style={{ color: tab === t.id ? '#090B10' : theme.textMuted, fontWeight: '800', fontSize: 12 }}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === 'npcs' &&
          campaign.npcs.map((npc) => {
            const loc = campaign.locations.find((l) => l.id === npc.locationId);
            const fac = campaign.factions.find((f) => f.id === npc.factionId);
            const dispColor =
              npc.disposition >= 15 ? theme.success : npc.disposition <= -15 ? theme.danger : theme.warning;
            return (
              <View key={npc.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{npc.name}</Text>
                  <Text style={{ color: dispColor, fontWeight: '800', fontSize: 12 }}>
                    Rep {npc.disposition >= 0 ? `+${npc.disposition}` : npc.disposition}
                  </Text>
                </View>
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>
                  {npc.role} {fac ? `· ${fac.name}` : ''} {loc ? `· 📍 ${loc.name}` : ''}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 12.5 }}>{npc.personality}</Text>
                <View style={[styles.memBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
                  <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: '800', marginBottom: 4 }}>
                    MEMORIES OF YOU
                  </Text>
                  {npc.memories.map((m, idx) => (
                    <Text key={idx} style={{ color: theme.text, fontSize: 12, marginBottom: 2 }}>
                      • [T{m.turn}] {m.summary}
                    </Text>
                  ))}
                </View>
              </View>
            );
          })}

        {tab === 'quests' &&
          campaign.quests.map((q) => (
            <View
              key={q.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: q.status === 'completed' ? theme.success : theme.border,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{q.title}</Text>
                <Text
                  style={{
                    color: q.status === 'completed' ? theme.success : theme.accent,
                    fontSize: 11,
                    fontWeight: '900',
                  }}
                >
                  {q.status.toUpperCase()}
                </Text>
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 12.5 }}>{q.description}</Text>
              <View style={{ gap: 4, marginTop: 4 }}>
                {q.objectives.map((o) => (
                  <Text
                    key={o.id}
                    style={{
                      color: o.completed ? theme.success : theme.text,
                      fontSize: 12.5,
                      textDecorationLine: o.completed ? 'line-through' : 'none',
                    }}
                  >
                    {o.completed ? '☑' : '☐'} {o.text}
                  </Text>
                ))}
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 4 }}>
                Reward: +{q.rewardXp} XP · +{q.rewardCurrency} {genre.currencyName}
              </Text>
            </View>
          ))}

        {tab === 'factions' &&
          campaign.factions.map((f) => {
            const pct = ((f.reputation + 100) / 200) * 100;
            return (
              <View key={f.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{f.name}</Text>
                  <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 12 }}>
                    {f.reputation >= 0 ? `+${f.reputation}` : f.reputation}
                  </Text>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 12.5 }}>{f.ethos}</Text>
                <View style={[styles.repTrack, { backgroundColor: theme.bg }]}>
                  <View style={[styles.repFill, { width: `${pct}%`, backgroundColor: theme.accent }]} />
                </View>
              </View>
            );
          })}

        {tab === 'clocks' &&
          campaign.clocks.map((clk) => (
            <View
              key={clk.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: clk.triggered ? theme.danger : theme.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{clk.name}</Text>
                <Text style={{ color: clk.triggered ? theme.danger : theme.warning, fontWeight: '900', fontSize: 12 }}>
                  {clk.triggered ? 'TRIGGERED' : `${clk.filled} / ${clk.segments}`}
                </Text>
              </View>
              <View style={styles.clockSegRow}>
                {Array.from({ length: clk.segments }).map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.clockSeg,
                      {
                        backgroundColor: idx < clk.filled ? theme.danger : theme.bg,
                        borderColor: theme.border,
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                Consequence: {clk.consequence}
              </Text>
            </View>
          ))}

        {tab === 'lore' &&
          campaign.lore.map((entry) => (
            <View key={entry.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{entry.title}</Text>
                <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '800' }}>
                  {entry.category.toUpperCase()}
                </Text>
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19 }}>{entry.content}</Text>
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 14, borderBottomWidth: 1, gap: 10 },
  title: { fontSize: 16, fontWeight: '800' },
  tabRow: { gap: 8 },
  tabBtn: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10 },
  scroll: { padding: 14, gap: 10, paddingBottom: 30 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  memBox: { marginTop: 4, borderRadius: 10, borderWidth: 1, padding: 10 },
  repTrack: { height: 7, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  repFill: { height: '100%', borderRadius: 4 },
  clockSegRow: { flexDirection: 'row', gap: 5, marginVertical: 4 },
  clockSeg: { flex: 1, height: 10, borderRadius: 4, borderWidth: 1 },
});
