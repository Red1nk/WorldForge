import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { CampaignState, GenrePack } from '../types/game';

export function MapScreen({
  campaign,
  genre,
  onTravel,
}: {
  campaign: CampaignState;
  genre: GenrePack;
  onTravel: (locationId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(campaign.currentLocationId);
  const theme = genre.theme;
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
