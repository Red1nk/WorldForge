import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GenrePack, PlayerCharacter } from '../types/game';
import { getEffectiveStat, rollArbitraryDice, statToModifier } from '../engine/dice';

interface DiceLogItem {
  label: string;
  rolls: number[];
  mod: number;
  total: number;
}

export function DiceTrayModal({
  visible,
  onClose,
  genre,
  character,
}: {
  visible: boolean;
  onClose: () => void;
  genre: GenrePack;
  character: PlayerCharacter;
}) {
  const [history, setHistory] = useState<DiceLogItem[]>([]);
  const theme = genre.theme;

  const doRoll = (sides: number, label: string, mod = 0) => {
    const res = rollArbitraryDice(sides, 1, mod);
    setHistory((prev) => [{ label, rolls: res.rolls, mod, total: res.total }, ...prev.slice(0, 11)]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="dice" size={20} color={theme.accent} />
              <Text style={[styles.title, { color: theme.text }]}>Dice Tray</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={22} color={theme.textMuted} />
            </Pressable>
          </View>

          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>POLYHEDRAL DICE</Text>
          <View style={styles.diceRow}>
            {[4, 6, 8, 10, 12, 20, 100].map((sides) => (
              <Pressable
                key={sides}
                onPress={() => doRoll(sides, `d${sides}`)}
                style={[styles.dieBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
              >
                <Text style={[styles.dieText, { color: theme.accent }]}>d{sides}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { color: theme.textMuted, marginTop: 14 }]}>
            QUICK STAT CHECKS (d20 + MOD)
          </Text>
          <View style={styles.statGrid}>
            {genre.stats.map((s) => {
              const eff = getEffectiveStat(character, s.key);
              const mod = statToModifier(eff);
              return (
                <Pressable
                  key={s.key}
                  onPress={() => doRoll(20, `${s.label} Check`, mod)}
                  style={[styles.statBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <Text style={[styles.statName, { color: theme.text }]}>{s.shortLabel}</Text>
                  <Text style={[styles.statMod, { color: theme.accent }]}>
                    {mod >= 0 ? `+${mod}` : mod}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { color: theme.textMuted, marginTop: 14 }]}>
            ROLL HISTORY
          </Text>
          <ScrollView style={{ maxHeight: 180 }}>
            {history.length === 0 ? (
              <Text style={{ color: theme.textMuted, fontSize: 13, paddingVertical: 12 }}>
                Tap any die or stat above to roll.
              </Text>
            ) : (
              history.map((h, i) => (
                <View key={i} style={[styles.logRow, { borderColor: theme.border }]}>
                  <Text style={{ color: theme.text, fontWeight: '600', fontSize: 13 }}>{h.label}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                    [{h.rolls.join(', ')}]{h.mod !== 0 ? ` ${h.mod > 0 ? '+' : ''}${h.mod}` : ''} ={' '}
                    <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 15 }}>{h.total}</Text>
                  </Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    padding: 18,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: '800' },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  diceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dieBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  dieText: { fontWeight: '800', fontSize: 14 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statBtn: {
    width: '31%',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statName: { fontWeight: '700', fontSize: 12 },
  statMod: { fontWeight: '800', fontSize: 14 },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
