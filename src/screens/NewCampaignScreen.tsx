import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CampaignState, GenreId, GmPersonaId } from '../types/game';
import { GENRE_PACKS, getGenrePack } from '../engine/genres';
import { GM_PERSONAS } from '../engine/personas';
import {
  ALIGNMENTS,
  getClassesForGenre,
  getRacesForGenre,
  roll4d6DropLowest,
} from '../engine/characterCatalog';
import { statToModifier } from '../engine/dice';
import { buildCharacterFromArchetype, seedInitialCampaign } from '../engine/dynamicDiscovery';

const CUSTOM_ACCENTS = ['#A78BFA', '#38BDF8', '#F43F5E', '#10B981', '#F59E0B', '#EC4899'];
const POINT_BUY_POOL = 18;

export function NewCampaignScreen({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (campaign: CampaignState) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 1) {
        setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4 | 5) : 1));
        return true;
      }
      onCancel();
      return true;
    });
    return () => sub.remove();
  }, [step, onCancel]);
  const [genreId, setGenreId] = useState<GenreId>('dark_fantasy');
  const [raceIdx, setRaceIdx] = useState(0);
  const [subraceIdx, setSubraceIdx] = useState(0);
  const [classIdx, setClassIdx] = useState(0);
  const [customRaceName, setCustomRaceName] = useState('');
  const [statMode, setStatMode] = useState<'point_buy' | 'rolled'>('point_buy');
  const [baseStats, setBaseStats] = useState<Record<string, number>>({});
  const [alignment, setAlignment] = useState('Chaotic Neutral');
  const [personaId, setPersonaId] = useState<GmPersonaId>('irreverent_tavern');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [charName, setCharName] = useState('');
  const [backstory, setBackstory] = useState('');

  // Custom World Builder fields
  const [customName, setCustomName] = useState('Steampunk Sky-Isles');
  const [customCurrency, setCustomCurrency] = useState('Brass');
  const [customSig, setCustomSig] = useState('Aether');
  const [customPremise, setCustomPremise] = useState(
    'Floating brass citadels drift above an endless storm sea. Your airship just docked with a stolen sky-chart.'
  );
  const [customAccent, setCustomAccent] = useState(CUSTOM_ACCENTS[0]);

  const genre = useMemo(() => {
    const base = getGenrePack(genreId);
    if (genreId !== 'custom') return base;
    return {
      ...base,
      name: customName || base.name,
      currencyName: customCurrency || base.currencyName,
      openingHook: customPremise || base.openingHook,
      theme: { ...base.theme, accent: customAccent, accentSoft: `${customAccent}28` },
    };
  }, [genreId, customName, customCurrency, customPremise, customAccent]);

  const races = useMemo(() => getRacesForGenre(genreId), [genreId]);
  const classes = useMemo(() => getClassesForGenre(genreId), [genreId]);
  const selectedRace = races[raceIdx] ?? races[0];
  const selectedSubrace = selectedRace.subraces[subraceIdx] ?? selectedRace.subraces[0];
  const selectedClass = classes[classIdx] ?? classes[0];
  const theme = genre.theme;

  const getBaseStatVal = (key: string) => baseStats[key] ?? 8;

  const pointsSpent = genre.stats.reduce(
    (sum, s) => sum + Math.max(0, getBaseStatVal(s.key) - 8),
    0
  );
  const pointsLeft = POINT_BUY_POOL - pointsSpent;

  const finalStats = useMemo(() => {
    const out: Record<string, number> = {};
    for (const s of genre.stats) {
      const base = statMode === 'point_buy' ? getBaseStatVal(s.key) : (baseStats[s.key] ?? 10);
      const rBonus =
        (selectedRace.statBonuses[s.key] ?? 0) + (selectedSubrace?.statBonuses[s.key] ?? 0);
      const cBonus = selectedClass.statModifiers[s.key] ?? 0;
      out[s.key] = Math.min(20, Math.max(6, base + rBonus + Math.max(0, cBonus)));
    }
    return out;
  }, [genre, baseStats, statMode, selectedRace, selectedSubrace, selectedClass]);

  const resetStatsForGenre = (gId: GenreId) => {
    const g = getGenrePack(gId);
    const fresh: Record<string, number> = {};
    for (const s of g.stats) fresh[s.key] = 10;
    setBaseStats(fresh);
    setStatMode('point_buy');
  };

  const adjustPointBuy = (key: string, delta: number) => {
    setStatMode('point_buy');
    const cur = getBaseStatVal(key);
    const next = cur + delta;
    if (next < 8 || next > 15) return;
    if (delta > 0 && pointsLeft <= 0) return;
    setBaseStats((prev) => ({ ...prev, [key]: next }));
  };

  const handleRollStats = () => {
    const rolled = roll4d6DropLowest(genre.stats.map((s) => s.key));
    setBaseStats(rolled);
    setStatMode('rolled');
  };

  const handleForge = () => {
    const character = buildCharacterFromArchetype(
      charName || 'Rowan',
      genre,
      selectedClass.id,
      backstory,
      finalStats,
      {
        raceId: selectedRace.id,
        subraceId: selectedSubrace?.id,
        customRaceName: genreId === 'custom' ? customRaceName : undefined,
        alignment,
      }
    );
    const campaign = seedInitialCampaign({
      title: campaignTitle,
      genre,
      gmPersonaId: personaId,
      character,
      customGenreConfig:
        genreId === 'custom'
          ? {
              name: customName,
              subtitle: 'Custom Forged Realm',
              currencyName: customCurrency,
              signatureResourceName: customSig,
              worldPremise: customPremise,
              accentColor: customAccent,
            }
          : undefined,
    });
    onCreated(campaign);
  };

  const stepTitles: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: '1. Choose Genre',
    2: `2. Race / Origin (${races.length})`,
    3: `3. Class & Path (${classes.length})`,
    4: '4. Ability Scores',
    5: '5. Identity & GM',
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.topBar, { borderColor: theme.border }]}>
        <Pressable
          onPress={step === 1 ? onCancel : () => setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5)}
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.topTitle, { color: theme.text }]}>{stepTitles[step]}</Text>
        <Text style={{ color: theme.accent, fontWeight: '900', fontSize: 12 }}>{step}/5</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* STEP 1: GENRE */}
        {step === 1 && (
          <>
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              Each genre unlocks 8–12 unique races, 8–12 D&D-style classes (Lv 1–20 + Subclasses), loot, crafting, and its own visual theme.
            </Text>
            <View style={styles.twoColGrid}>
              {GENRE_PACKS.map((g) => {
                const selected = g.id === genreId;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      setGenreId(g.id);
                      setRaceIdx(0);
                      setSubraceIdx(0);
                      setClassIdx(0);
                      resetStatsForGenre(g.id);
                    }}
                    style={[
                      styles.gridCard,
                      {
                        backgroundColor: selected ? g.theme.surfaceElevated : '#131722',
                        borderColor: selected ? g.theme.accent : '#232A3B',
                      },
                    ]}
                  >
                    <View style={[styles.iconCircle, { backgroundColor: g.theme.accentSoft }]}>
                      <Ionicons name={g.icon as any} size={18} color={g.theme.accent} />
                    </View>
                    <Text style={[styles.cardTitle, { color: '#F8FAFC' }]}>{g.name}</Text>
                    <Text style={[styles.cardSub, { color: '#94A3B8' }]} numberOfLines={2}>
                      {g.subtitle}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {genreId === 'custom' && (
              <View style={[styles.box, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
                <Text style={[styles.sectionLabel, { color: theme.accent }]}>CUSTOM WORLD BUILDER</Text>
                <TextInput
                  value={customName}
                  onChangeText={setCustomName}
                  placeholder="World / Genre Name"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={customCurrency}
                    onChangeText={setCustomCurrency}
                    placeholder="Currency"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                  />
                  <TextInput
                    value={customSig}
                    onChangeText={setCustomSig}
                    placeholder="Signature Stat"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                  />
                </View>
                <TextInput
                  value={customPremise}
                  onChangeText={setCustomPremise}
                  placeholder="Opening premise..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  style={[styles.input, { minHeight: 68, color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {CUSTOM_ACCENTS.map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => setCustomAccent(c)}
                      style={[
                        styles.swatch,
                        { backgroundColor: c, borderWidth: customAccent === c ? 3 : 0, borderColor: '#FFF' },
                      ]}
                    />
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        {/* STEP 2: RACE / SPECIES / ORIGIN */}
        {step === 2 && (
          <>
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              Choose your lineage or origin in {genre.name}. Every race grants permanent stat bonuses and passive traits.
            </Text>

            {genreId === 'custom' && (
              <TextInput
                value={customRaceName}
                onChangeText={setCustomRaceName}
                placeholder="Optional: type your own custom species/race name..."
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { marginBottom: 12, color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
              />
            )}

            <View style={{ gap: 10 }}>
              {races.map((r, idx) => {
                const selected = idx === raceIdx;
                const bonusChips = Object.entries(r.statBonuses).map(([k, v]) => {
                  const st = genre.stats.find((s) => s.key === k);
                  return `+${v} ${st?.shortLabel ?? k.toUpperCase()}`;
                });
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => {
                      setRaceIdx(idx);
                      setSubraceIdx(0);
                    }}
                    style={[
                      styles.listCard,
                      {
                        backgroundColor: selected ? theme.surfaceElevated : theme.surface,
                        borderColor: selected ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardTitle, { color: theme.text }]}>{r.name}</Text>
                      <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: '700' }}>
                        {r.subraces.length} subraces {selected ? '✓' : ''}
                      </Text>
                    </View>
                    <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600' }}>{r.tagline}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>{r.description}</Text>
                    <View style={styles.pillWrap}>
                      {bonusChips.map((b, i) => (
                        <View key={i} style={[styles.miniTag, { backgroundColor: theme.accentSoft }]}>
                          <Text style={{ color: theme.accent, fontSize: 10.5, fontWeight: '800' }}>{b}</Text>
                        </View>
                      ))}
                      {r.bonusVitality ? (
                        <View style={[styles.miniTag, { backgroundColor: `${theme.danger}22` }]}>
                          <Text style={{ color: theme.danger, fontSize: 10.5, fontWeight: '800' }}>+{r.bonusVitality} HP</Text>
                        </View>
                      ) : null}
                      {r.traits.map((t, i) => (
                        <View key={`t${i}`} style={[styles.miniTag, { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.border }]}>
                          <Text style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: '700' }}>{t}</Text>
                        </View>
                      ))}
                    </View>

                    {/* Inline Subrace Selector when Race is selected */}
                    {selected && r.subraces.length > 0 && (
                      <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: theme.border, gap: 6 }}>
                        <Text style={{ color: theme.accent, fontSize: 10.5, fontWeight: '900', letterSpacing: 0.8 }}>
                          CHOOSE {r.name.toUpperCase()} SUBRACE / VARIANT
                        </Text>
                        {r.subraces.map((sub, sIdx) => {
                          const subActive = sIdx === subraceIdx;
                          const subBonuses = Object.entries(sub.statBonuses).map(([k, v]) => {
                            const st = genre.stats.find((s) => s.key === k);
                            return `+${v} ${st?.shortLabel ?? k.toUpperCase()}`;
                          });
                          return (
                            <Pressable
                              key={sub.id}
                              onPress={() => setSubraceIdx(sIdx)}
                              style={[
                                styles.subraceRow,
                                {
                                  backgroundColor: subActive ? theme.accentSoft : theme.bg,
                                  borderColor: subActive ? theme.accent : theme.border,
                                },
                              ]}
                            >
                              <View style={{ flex: 1 }}>
                                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 13 }}>
                                  {sub.name}
                                </Text>
                                <Text style={{ color: theme.textMuted, fontSize: 11 }}>{sub.tagline}</Text>
                                <Text style={{ color: theme.accent, fontSize: 10.5, fontWeight: '700', marginTop: 2 }}>
                                  {subBonuses.join(' · ')} · Trait: {sub.trait}
                                  {sub.bonusVitality ? ` · +${sub.bonusVitality} HP` : ''}
                                </Text>
                              </View>
                              <Ionicons
                                name={subActive ? 'radio-button-on' : 'radio-button-off'}
                                size={18}
                                color={subActive ? theme.accent : theme.textMuted}
                              />
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {/* STEP 3: CLASS & LV 1-20 PROGRESSION PREVIEW */}
        {step === 3 && (
          <>
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              Classes evolve from Level 1 to Level 20 like D&D—unlocking your Subclass choice at Level 3 and Ability Score Improvements at Levels 4, 8, 12, 16, and 19.
            </Text>

            <View style={styles.twoColGrid}>
              {classes.map((c, idx) => {
                const selected = idx === classIdx;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setClassIdx(idx)}
                    style={[
                      styles.gridCard,
                      {
                        backgroundColor: selected ? theme.surfaceElevated : theme.surface,
                        borderColor: selected ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
                        {c.name}
                      </Text>
                      <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '900' }}>
                        d{c.hitDie}
                      </Text>
                    </View>
                    <Text style={[styles.cardSub, { color: theme.textMuted }]} numberOfLines={2}>
                      {c.tagline}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Detailed Class Preview Panel */}
            <View style={[styles.box, { backgroundColor: theme.surface, borderColor: theme.accent, marginTop: 14 }]}>
              <View style={styles.rowBetween}>
                <Text style={{ color: theme.text, fontSize: 17, fontWeight: '900' }}>{selectedClass.name}</Text>
                <View style={[styles.miniTag, { backgroundColor: theme.accentSoft }]}>
                  <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900' }}>
                    Hit Die d{selectedClass.hitDie}
                  </Text>
                </View>
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 12.5 }}>{selectedClass.description}</Text>

              <Text style={[styles.sectionLabel, { color: theme.accent, marginTop: 6 }]}>
                LEVEL 3 SUBCLASS PATHS
              </Text>
              <View style={styles.pillWrap}>
                {selectedClass.subclasses.map((sc) => (
                  <View key={sc.id} style={[styles.miniTag, { backgroundColor: theme.bg, borderWidth: 1, borderColor: `${theme.accent}66` }]}>
                    <Text style={{ color: theme.text, fontSize: 11, fontWeight: '800' }}>{sc.name}</Text>
                  </View>
                ))}
              </View>

              <Text style={[styles.sectionLabel, { color: theme.accent, marginTop: 6 }]}>
                KEY MILESTONES (LV 1 → LV 20)
              </Text>
              {selectedClass.features.slice(0, 6).map((f) => (
                <Text key={`${f.level}_${f.name}`} style={{ color: theme.textMuted, fontSize: 12 }}>
                  <Text style={{ color: theme.text, fontWeight: '800' }}>Lv.{f.level} {f.name}:</Text> {f.description}
                </Text>
              ))}
            </View>
          </>
        )}

        {/* STEP 4: ABILITY SCORES (POINT-BUY OR 4D6 DROP LOWEST) */}
        {step === 4 && (
          <>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted, marginBottom: 0 }]}>
                {statMode === 'point_buy' ? `POINT BUY (${pointsLeft} PTS LEFT)` : 'ROLLED (4d6 DROP LOWEST)'}
              </Text>
              <Pressable
                onPress={handleRollStats}
                style={[styles.rollBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
              >
                <Ionicons name="dice" size={14} color={theme.accent} />
                <Text style={{ color: theme.accent, fontWeight: '900', fontSize: 12 }}>Roll 4d6</Text>
              </Pressable>
            </View>

            <Text style={[styles.hint, { color: theme.textMuted, marginTop: 6 }]}>
              Includes bonuses from {selectedRace.name}
              {selectedSubrace ? ` (${selectedSubrace.name})` : ''} + {selectedClass.name}.
            </Text>

            <View style={{ gap: 8 }}>
              {genre.stats.map((s) => {
                const finalVal = finalStats[s.key];
                const mod = statToModifier(finalVal);
                const rBonus =
                  (selectedRace.statBonuses[s.key] ?? 0) +
                  (selectedSubrace?.statBonuses[s.key] ?? 0);
                const cBonus = Math.max(0, selectedClass.statModifiers[s.key] ?? 0);
                return (
                  <View
                    key={s.key}
                    style={[styles.statRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }}>{s.label}</Text>
                      <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                        Base {statMode === 'point_buy' ? getBaseStatVal(s.key) : (baseStats[s.key] ?? 10)}
                        {rBonus ? ` + ${rBonus} race` : ''}
                        {cBonus ? ` + ${cBonus} class` : ''}
                      </Text>
                    </View>

                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => adjustPointBuy(s.key, -1)}
                        style={[styles.stepBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                      >
                        <Text style={{ color: theme.text, fontWeight: '900' }}>-</Text>
                      </Pressable>
                      <View style={{ alignItems: 'center', minWidth: 44 }}>
                        <Text style={{ color: theme.text, fontSize: 18, fontWeight: '900' }}>{finalVal}</Text>
                        <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800' }}>
                          {mod >= 0 ? `+${mod}` : mod}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => adjustPointBuy(s.key, 1)}
                        style={[styles.stepBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                      >
                        <Text style={{ color: theme.text, fontWeight: '900' }}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* STEP 5: IDENTITY, ALIGNMENT & GM PERSONA */}
        {step === 5 && (
          <>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>CHARACTER NAME</Text>
            <TextInput
              value={charName}
              onChangeText={setCharName}
              placeholder="e.g. Rowan, Vex, Kaelen..."
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
            />

            <Text style={[styles.sectionLabel, { color: theme.textMuted, marginTop: 14 }]}>ALIGNMENT</Text>
            <View style={styles.alignGrid}>
              {ALIGNMENTS.map((al) => {
                const active = al === alignment;
                return (
                  <Pressable
                    key={al}
                    onPress={() => setAlignment(al)}
                    style={[
                      styles.alignBtn,
                      {
                        backgroundColor: active ? theme.accent : theme.surface,
                        borderColor: active ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#090B10' : theme.textMuted,
                        fontSize: 11,
                        fontWeight: '800',
                        textAlign: 'center',
                      }}
                    >
                      {al}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textMuted, marginTop: 14 }]}>
              GAME MASTER PERSONA
            </Text>
            {GM_PERSONAS.map((p) => {
              const selected = p.id === personaId;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setPersonaId(p.id)}
                  style={[
                    styles.personaCard,
                    {
                      backgroundColor: selected ? theme.surfaceElevated : theme.surface,
                      borderColor: selected ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Ionicons name={p.icon as any} size={18} color={selected ? theme.accent : theme.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }}>{p.name}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11.5 }}>{p.tagline}</Text>
                  </View>
                </Pressable>
              );
            })}

            <Text style={[styles.sectionLabel, { color: theme.textMuted, marginTop: 14 }]}>
              CAMPAIGN TITLE & BACKSTORY (OPTIONAL)
            </Text>
            <TextInput
              value={campaignTitle}
              onChangeText={setCampaignTitle}
              placeholder={`Campaign Title (default: ${genre.name})`}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { marginBottom: 8, color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
            />
            <TextInput
              value={backstory}
              onChangeText={setBackstory}
              placeholder="A brief hook, grudge, oath, or secret..."
              placeholderTextColor={theme.textMuted}
              multiline
              style={[styles.input, { minHeight: 72, color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
            />
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        {step < 5 ? (
          <Pressable
            onPress={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5)}
            style={[styles.nextBtn, { backgroundColor: theme.accent }]}
          >
            <Text style={styles.nextBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={18} color="#090B10" />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleForge}
            style={[styles.nextBtn, { backgroundColor: theme.accent }]}
          >
            <Ionicons name="flame" size={18} color="#090B10" />
            <Text style={styles.nextBtnText}>
              Forge {selectedRace.name} {selectedClass.name}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  topTitle: { fontSize: 16, fontWeight: '800' },
  scroll: { padding: 14, paddingBottom: 32 },
  hint: { fontSize: 12.5, marginBottom: 12, lineHeight: 18 },
  twoColGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  gridCard: {
    width: '48.4%',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 11,
    gap: 5,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  cardSub: { fontSize: 11, lineHeight: 15 },
  listCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
    gap: 4,
  },
  subraceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  miniTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  box: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 8 },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  sectionLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  rollBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alignGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  alignBtn: {
    width: '31.6%',
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  personaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 11,
    marginBottom: 8,
  },
  footer: { padding: 14, borderTopWidth: 1 },
  nextBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  nextBtnText: { color: '#090B10', fontSize: 15, fontWeight: '900' },
});
