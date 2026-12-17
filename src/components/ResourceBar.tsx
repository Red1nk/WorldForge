import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DiscoveryEventBadge, GenreTheme } from '../types/game';

export function ResourceBar({
  label,
  value,
  max,
  color,
  theme,
  compact,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  theme: GenreTheme;
  compact?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <View style={[styles.barWrap, compact && { flex: 1 }]}>
      <View style={styles.barHeader}>
        <Text style={[styles.barLabel, { color: theme.textMuted }]}>{label}</Text>
        <Text style={[styles.barVal, { color: theme.text }]}>
          {value}/{max}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.border }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const BADGE_COLORS: Record<DiscoveryEventBadge['type'], string> = {
  location: '#38BDF8',
  npc: '#A78BFA',
  quest: '#FBBF24',
  lore: '#60A5FA',
  item: '#4ADE80',
  clock: '#FB7185',
  reputation: '#F59E0B',
  combat: '#EF4444',
  level_up: '#FDE047',
  secret: '#C084FC',
};

export function DiscoveryBadgeChip({ badge }: { badge: DiscoveryEventBadge }) {
  const color = BADGE_COLORS[badge.type] || '#94A3B8';
  return (
    <View style={[styles.badge, { borderColor: `${color}66`, backgroundColor: `${color}1A` }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{badge.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  barWrap: { gap: 3 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  barVal: { fontSize: 10, fontWeight: '700' },
  track: { height: 6, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontWeight: '700' },
});
