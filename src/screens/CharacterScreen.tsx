import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CampaignState, CraftingRecipe, GenrePack } from '../types/game';
import { RARITY_META } from '../engine/genres';
import { getClassById, getSubclassById } from '../engine/characterCatalog';
import { getEffectiveStat, statToModifier } from '../engine/dice';
import { getArmorRating, getWeaponDamage } from '../engine/combat';
import { canCraftRecipe } from '../engine/crafting';
import { ResourceBar } from '../components/ResourceBar';
import { getEffectiveDbzPowerLevel } from '../engine/genreModules';

export function CharacterScreen({
  campaign,
  genre,
  onToggleEquip,
  onUseItem,
  onCraft,
  onChooseSubclass,
  onSpendStatPoint,
}: {
  campaign: CampaignState;
  genre: GenrePack;
  onToggleEquip: (itemId: string) => void;
  onUseItem: (itemId: string) => void;
  onCraft: (recipe: CraftingRecipe) => void;
  onChooseSubclass: (subclassId: string) => void;
  onSpendStatPoint: (statKey: string) => void;
}) {
  const [tab, setTab] = useState<'stats' | 'class' | 'inventory' | 'craft'>('stats');
  const theme = genre.theme;
  const char = campaign.character;
  const cls = getClassById(genre.id, char.archetypeId);
  const chosenSub = getSubclassById(genre.id, char.archetypeId, char.subclassId);

  const roadmap = [...cls.features, ...(chosenSub?.features ?? [])].sort(
    (a, b) => a.level - b.level
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: theme.text }]}>{char.name}</Text>
            <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>
              Lv.{char.level} {char.raceName || ''}
              {char.subraceName ? ` (${char.subraceName})` : ''} {char.archetypeName}
              {char.subclassName ? ` · ${char.subclassName}` : ''} · d{char.hitDie || cls.hitDie}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 11 }}>
              {char.alignment || 'Neutral'} · {char.currency} {genre.currencyName}
            </Text>
          </View>
          <View style={styles.combatMini}>
            <Text style={{ color: theme.textMuted, fontSize: 11 }}>
              DMG <Text style={{ color: theme.text, fontWeight: '800' }}>{getWeaponDamage(char)}</Text>
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 11 }}>
              ARM <Text style={{ color: theme.text, fontWeight: '800' }}>{getArmorRating(char)}</Text>
            </Text>
          </View>
        </View>

        <ResourceBar
          label={char.level >= 20 ? 'MAX LEVEL (20)' : `XP to Lv.${char.level + 1}`}
          value={char.level >= 20 ? 1 : char.xp}
          max={char.level >= 20 ? 1 : char.xpToNext}
          color={theme.accent}
          theme={theme}
        />

        {(char.pendingSubclassChoice || (char.unspentStatPoints ?? 0) > 0) && (
          <Pressable
            onPress={() => setTab(char.pendingSubclassChoice ? 'class' : 'stats')}
            style={[styles.levelBanner, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
          >
            <Ionicons name="sparkles" size={15} color={theme.accent} />
            <Text style={{ color: theme.accent, fontWeight: '900', fontSize: 12, flex: 1 }}>
              {char.pendingSubclassChoice
                ? 'Level 3 Milestone! Choose your Subclass in Class Tree'
                : `Ability Score Improvement: ${char.unspentStatPoints} Stat Points to spend!`}
            </Text>
          </Pressable>
        )}

        <View style={styles.subTabs}>
          {(
            [
              { id: 'stats', label: 'Stats' },
              { id: 'class', label: 'Class Tree' },
              { id: 'inventory', label: `Gear (${char.inventory.length})` },
              { id: 'craft', label: 'Craft' },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[
                styles.subTab,
                { backgroundColor: tab === t.id ? theme.accent : theme.surfaceElevated },
              ]}
            >
              <Text
                style={{
                  color: tab === t.id ? '#090B10' : theme.textMuted,
                  fontWeight: '800',
                  fontSize: 11.5,
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* STATS TAB */}
        {tab === 'stats' && (
          <>
            {campaign.genreId === 'dbz_mud' && campaign.dbzState && (
              <View
                style={{
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 10,
                  backgroundColor: theme.surface,
                  borderColor: theme.accent,
                  borderWidth: 1.5,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1 }}>
                      SCOUTER READOUT · POWER LEVEL
                    </Text>
                    <Text style={{ color: theme.accent, fontSize: 22, fontWeight: '900', marginTop: 2 }}>
                      {getEffectiveDbzPowerLevel(campaign).toLocaleString()}
                    </Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                      Base PL: {campaign.dbzState.powerLevel.toLocaleString()} · Form: {campaign.dbzState.activeForm}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 3 }}>
                    <Text style={{ color: theme.secondary, fontSize: 12, fontWeight: '800' }}>
                      Gravity: {campaign.dbzState.gravitySetting}x G
                    </Text>
                    <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>
                      Dragon Balls: {campaign.dbzState.dragonBallsFound.length}/7
                    </Text>
                  </View>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 8 }}>
                  Forms: {campaign.dbzState.unlockedForms.join(', ')}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 2 }}>
                  Techniques: {campaign.dbzState.learnedTechniques.join(', ')}
                </Text>
              </View>
            )}
            <View style={styles.statGrid}>
              {genre.stats.map((s) => {
                const eff = getEffectiveStat(char, s.key);
                const mod = statToModifier(eff);
                const canBoost = (char.unspentStatPoints ?? 0) > 0 && (char.stats[s.key] ?? 10) < 20;
                return (
                  <View
                    key={s.key}
                    style={[styles.statCard, { backgroundColor: theme.surface, borderColor: canBoost ? theme.accent : theme.border }]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: '700' }}>
                        {s.label.toUpperCase()}
                      </Text>
                      {canBoost && (
                        <Pressable
                          onPress={() => onSpendStatPoint(s.key)}
                          style={[styles.plusBtn, { backgroundColor: theme.accent }]}
                        >
                          <Text style={{ color: '#090B10', fontWeight: '900', fontSize: 11 }}>+1</Text>
                        </Pressable>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                      <Text style={{ color: theme.text, fontSize: 22, fontWeight: '900' }}>{eff}</Text>
                      <Text style={{ color: theme.accent, fontSize: 13, fontWeight: '800' }}>
                        ({mod >= 0 ? `+${mod}` : mod})
                      </Text>
                    </View>
                    <Text style={{ color: theme.textMuted, fontSize: 10.5, marginTop: 4 }} numberOfLines={2}>
                      {s.description}
                    </Text>
                  </View>
                );
              })}
            </View>

            {char.racialTraits && char.racialTraits.length > 0 && (
              <View style={[styles.block, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.blockTitle, { color: theme.accent }]}>
                  RACIAL TRAITS ({char.raceName?.toUpperCase()})
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {char.racialTraits.map((t, i) => (
                    <View key={i} style={[styles.perkChip, { backgroundColor: theme.bg, borderColor: theme.border }]}>
                      <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>{t}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={[styles.block, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.blockTitle, { color: theme.accent }]}>PERKS & STARTING FEATURES</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {char.perks.map((p, i) => (
                  <View key={i} style={[styles.perkChip, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}55` }]}>
                    <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '700' }}>{p}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.block, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.blockTitle, { color: theme.accent }]}>BACKSTORY</Text>
              <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 19 }}>{char.backstory}</Text>
            </View>
          </>
        )}

        {/* CLASS TREE TAB (LV 1 -> LV 20 + SUBCLASS SELECTION) */}
        {tab === 'class' && (
          <>
            {char.pendingSubclassChoice && (
              <View style={[styles.block, { backgroundColor: theme.surfaceElevated, borderColor: theme.accent }]}>
                <Text style={[styles.blockTitle, { color: theme.accent }]}>
                  CHOOSE YOUR LEVEL 3 SUBCLASS
                </Text>
                {cls.subclasses.map((sc) => (
                  <Pressable
                    key={sc.id}
                    onPress={() => onChooseSubclass(sc.id)}
                    style={[styles.subChoiceCard, { backgroundColor: theme.bg, borderColor: theme.border }]}
                  >
                    <Text style={{ color: theme.text, fontWeight: '900', fontSize: 14 }}>{sc.name}</Text>
                    <Text style={{ color: theme.accent, fontSize: 12 }}>{sc.tagline}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11.5, marginTop: 2 }}>
                      Lv.3: {sc.features[0]?.name} — {sc.features[0]?.description}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {!char.subclassId && !char.pendingSubclassChoice && (
              <View style={[styles.block, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.blockTitle, { color: theme.textMuted }]}>
                  SUBCLASSES UNLOCK AT LEVEL 3 (900 XP)
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                  Available paths: {cls.subclasses.map((s) => s.name).join(' · ')}
                </Text>
              </View>
            )}

            <View style={{ gap: 8 }}>
              {roadmap.map((feat, idx) => {
                const unlocked = feat.level <= char.level;
                return (
                  <View
                    key={`${feat.level}_${feat.name}_${idx}`}
                    style={[
                      styles.roadmapCard,
                      {
                        backgroundColor: unlocked ? theme.surface : theme.bg,
                        borderColor: unlocked ? theme.accent : theme.border,
                        opacity: unlocked ? 1 : 0.65,
                      },
                    ]}
                  >
                    <View style={[styles.lvlCircle, { backgroundColor: unlocked ? theme.accent : theme.surfaceElevated }]}>
                      <Text style={{ color: unlocked ? '#090B10' : theme.textMuted, fontWeight: '900', fontSize: 12 }}>
                        {feat.level}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 13.5 }}>
                          {feat.name}
                        </Text>
                        {feat.isSubclassFeature && (
                          <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '900' }}>
                            SUBCLASS
                          </Text>
                        )}
                      </View>
                      <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
                        {feat.description}
                      </Text>
                    </View>
                    <Ionicons
                      name={unlocked ? 'checkmark-circle' : 'lock-closed-outline'}
                      size={16}
                      color={unlocked ? theme.success : theme.textMuted}
                    />
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* INVENTORY TAB */}
        {tab === 'inventory' && (
          <View style={{ gap: 10 }}>
            {char.inventory.map((item) => {
              const rMeta = RARITY_META[item.rarity];
              const equippable = ['weapon', 'armor', 'accessory', 'tool'].includes(item.slot);
              return (
                <View
                  key={item.id}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: item.equipped ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ color: rMeta.color, fontWeight: '800', fontSize: 14 }}>
                        {item.name}
                      </Text>
                      {item.quantity > 1 && (
                        <Text style={{ color: theme.textMuted, fontSize: 12 }}>x{item.quantity}</Text>
                      )}
                      {item.equipped && (
                        <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '900' }}>EQUIPPED</Text>
                      )}
                    </View>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>{item.description}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                      {item.slot.toUpperCase()}
                      {item.damageBonus ? ` · +${item.damageBonus} DMG` : ''}
                      {item.armorBonus ? ` · +${item.armorBonus} ARM` : ''}
                      {item.healVitality ? ` · +${item.healVitality} HP` : ''}
                      {item.healEnergy ? ` · +${item.healEnergy} ENG` : ''}
                    </Text>
                  </View>

                  {equippable && (
                    <Pressable
                      onPress={() => onToggleEquip(item.id)}
                      style={[
                        styles.itemBtn,
                        { backgroundColor: item.equipped ? theme.surfaceElevated : theme.accent },
                      ]}
                    >
                      <Text
                        style={{
                          color: item.equipped ? theme.text : '#090B10',
                          fontWeight: '800',
                          fontSize: 12,
                        }}
                      >
                        {item.equipped ? 'Unequip' : 'Equip'}
                      </Text>
                    </Pressable>
                  )}

                  {item.slot === 'consumable' && (
                    <Pressable
                      onPress={() => onUseItem(item.id)}
                      style={[styles.itemBtn, { backgroundColor: theme.success }]}
                    >
                      <Text style={{ color: '#090B10', fontWeight: '800', fontSize: 12 }}>Use</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* CRAFTING TAB */}
        {tab === 'craft' && (
          <View style={{ gap: 10 }}>
            {genre.discovery.craftingRecipes.map((rec) => {
              const ready = canCraftRecipe(char, rec);
              return (
                <View
                  key={rec.id}
                  style={[styles.block, { backgroundColor: theme.surface, borderColor: ready ? theme.accent : theme.border }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: theme.text, fontWeight: '800', fontSize: 15 }}>{rec.name}</Text>
                    <Ionicons name="hammer-outline" size={16} color={ready ? theme.accent : theme.textMuted} />
                  </View>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>{rec.description}</Text>
                  <Text style={{ color: theme.text, fontSize: 12, marginTop: 4 }}>
                    Requires: {rec.ingredients.map((i) => `${i.count}x ${i.materialName}`).join(' + ')}
                  </Text>
                  <Text style={{ color: theme.success, fontSize: 12 }}>
                    Produces: {rec.result.name} ({rec.result.rarity})
                  </Text>
                  <Pressable
                    disabled={!ready}
                    onPress={() => onCraft(rec)}
                    style={[
                      styles.craftBtn,
                      { backgroundColor: ready ? theme.accent : theme.surfaceElevated },
                    ]}
                  >
                    <Text style={{ color: ready ? '#090B10' : theme.textMuted, fontWeight: '900', fontSize: 13 }}>
                      {ready ? 'Craft Now' : 'Missing Materials'}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 14, borderBottomWidth: 1, gap: 9 },
  name: { fontSize: 18, fontWeight: '900' },
  combatMini: { alignItems: 'flex-end', gap: 2 },
  levelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  subTabs: { flexDirection: 'row', gap: 6 },
  subTab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  scroll: { padding: 14, gap: 12, paddingBottom: 30 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48.2%', borderRadius: 14, borderWidth: 1, padding: 12 },
  plusBtn: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  block: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  blockTitle: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  perkChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  subChoiceCard: { borderWidth: 1, borderRadius: 12, padding: 11, gap: 2 },
  roadmapCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  lvlCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  itemBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  craftBtn: { marginTop: 6, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
});
