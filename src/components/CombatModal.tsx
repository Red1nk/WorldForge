import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActiveCombat, GenrePack, PlayerCharacter } from '../types/game';
import { CombatActionType } from '../engine/combat';
import { ResourceBar } from './ResourceBar';

export function CombatModal({
  visible,
  combat,
  character,
  genre,
  onAction,
  onMinimize,
}: {
  visible: boolean;
  combat: ActiveCombat | null;
  character: PlayerCharacter;
  genre: GenrePack;
  onAction: (action: CombatActionType, targetId?: string) => void;
  onMinimize: () => void;
}) {
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | undefined>(undefined);
  if (!combat) return null;
  const theme = genre.theme;
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const activeTargetId =
    alive.find((e) => e.id === selectedEnemyId)?.id ?? alive[0]?.id;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onMinimize}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.danger }]}>
          <View style={styles.topRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="flash" size={20} color={theme.danger} />
              <Text style={[styles.title, { color: theme.text }]}>
                COMBAT — ROUND {combat.round}
              </Text>
            </View>
            <Pressable onPress={onMinimize} hitSlop={10}>
              <Ionicons name="chevron-down" size={22} color={theme.textMuted} />
            </Pressable>
          </View>

          <View style={{ gap: 8, marginBottom: 12 }}>
            {combat.enemies.map((foe) => {
              const isTarget = foe.id === activeTargetId;
              const dead = foe.hp <= 0;
              return (
                <Pressable
                  key={foe.id}
                  disabled={dead}
                  onPress={() => setSelectedEnemyId(foe.id)}
                  style={[
                    styles.enemyCard,
                    {
                      backgroundColor: theme.surfaceElevated,
                      borderColor: isTarget ? theme.danger : theme.border,
                      opacity: dead ? 0.4 : 1,
                    },
                  ]}
                >
                  <View style={styles.enemyHeader}>
                    <Text style={[styles.enemyName, { color: theme.text }]}>
                      {dead ? `☠ ${foe.name}` : foe.name}
                    </Text>
                    <Text style={[styles.intentBadge, { color: theme.warning }]}>
                      {foe.stunnedTurns ? 'STUNNED' : `Intent: ${foe.intent}`}
                    </Text>
                  </View>
                  <ResourceBar
                    label="Enemy HP"
                    value={foe.hp}
                    max={foe.maxHp}
                    color={theme.danger}
                    theme={theme}
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.playerBars}>
            <ResourceBar
              label={genre.resources[0].shortLabel}
              value={character.vitality}
              max={character.maxVitality}
              color={genre.resources[0].color}
              theme={theme}
              compact
            />
            <ResourceBar
              label={genre.resources[1].shortLabel}
              value={character.energy}
              max={character.maxEnergy}
              color={genre.resources[1].color}
              theme={theme}
              compact
            />
          </View>

          <ScrollView
            style={[styles.logBox, { backgroundColor: theme.bg, borderColor: theme.border }]}
          >
            {combat.log.map((line, i) => (
              <Text key={i} style={[styles.logLine, { color: theme.textMuted }]}>
                • {line}
              </Text>
            ))}
          </ScrollView>

          <View style={styles.actionsGrid}>
            <Pressable
              onPress={() => onAction('attack', activeTargetId)}
              style={[styles.actionBtn, { backgroundColor: theme.danger }]}
            >
              <Ionicons name="hammer-outline" size={16} color="#FFF" />
              <Text style={styles.actionText}>Strike</Text>
            </Pressable>

            <Pressable
              onPress={() => onAction('power_skill', activeTargetId)}
              style={[styles.actionBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="sparkles" size={16} color="#090B10" />
              <Text style={[styles.actionText, { color: '#090B10' }]}>Skill (8)</Text>
            </Pressable>

            <Pressable
              onPress={() => onAction('defend', activeTargetId)}
              style={[styles.actionBtn, { backgroundColor: theme.surfaceElevated, borderWidth: 1, borderColor: theme.border }]}
            >
              <Ionicons name="shield-outline" size={16} color={theme.text} />
              <Text style={[styles.actionText, { color: theme.text }]}>Defend</Text>
            </Pressable>

            <Pressable
              onPress={() => onAction('parley', activeTargetId)}
              style={[styles.actionBtn, { backgroundColor: theme.surfaceElevated, borderWidth: 1, borderColor: theme.border }]}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={theme.text} />
              <Text style={[styles.actionText, { color: theme.text }]}>Parley</Text>
            </Pressable>

            <Pressable
              onPress={() => onAction('flee', activeTargetId)}
              style={[styles.actionBtnFull, { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.border }]}
            >
              <Text style={[styles.actionText, { color: theme.textMuted }]}>Attempt to Flee</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    maxHeight: '88%',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  enemyCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  enemyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  enemyName: { fontSize: 14, fontWeight: '800' },
  intentBadge: { fontSize: 11, fontWeight: '700' },
  playerBars: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  logBox: {
    maxHeight: 140,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 12,
  },
  logLine: { fontSize: 12, lineHeight: 18, marginBottom: 4 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionBtnFull: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
  },
  actionText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
});
