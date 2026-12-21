import React, { useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

import { AISettings, CampaignState, CraftingRecipe } from './src/types/game';
import {
  DEFAULT_AI_SETTINGS,
  deleteCampaign,
  exportCampaignToJson,
  importCampaignFromJson,
  listCampaigns,
  loadSettings,
  saveCampaign,
  saveSettings,
} from './src/db/database';
import { getEffectiveGenrePack } from './src/engine/genres';
import { generateDynamicOpening } from './src/engine/aiProviders';
import { discoverNewNpc } from './src/engine/dynamicDiscovery';
import { processPlayerTurn, restAtLocation, travelToLocation } from './src/engine/gameLoop';
import { CombatActionType, resolveCombatTurn } from './src/engine/combat';
import { craftRecipe, toggleEquipItem, useConsumableItem } from './src/engine/crafting';
import { chooseCharacterSubclass, spendCharacterStatPoint } from './src/engine/progression';
import { makeId } from './src/utils/id';

import { HomeScreen } from './src/screens/HomeScreen';
import { NewCampaignScreen } from './src/screens/NewCampaignScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { MapScreen } from './src/screens/MapScreen';
import { CharacterScreen } from './src/screens/CharacterScreen';
import { CodexScreen } from './src/screens/CodexScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { DiceTrayModal } from './src/components/DiceTrayModal';
import { CombatModal } from './src/components/CombatModal';

type AppRoute = 'home' | 'new_campaign' | 'settings_global' | 'campaign';
type CampaignTab = 'play' | 'map' | 'hero' | 'codex' | 'ai';

function WorldForgeRoot() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [tab, setTab] = useState<CampaignTab>('play');
  const [campaigns, setCampaigns] = useState<CampaignState[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<CampaignState | null>(null);
  const [settings, setSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [diceVisible, setDiceVisible] = useState(false);
  const [combatVisible, setCombatVisible] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    (async () => {
      const [loadedSettings, loadedCampaigns] = await Promise.all([
        loadSettings(),
        listCampaigns(),
      ]);
      setSettings(loadedSettings);
      setCampaigns(loadedCampaigns);
    })();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (diceVisible) {
        setDiceVisible(false);
        return true;
      }
      if (combatVisible) {
        setCombatVisible(false);
        return true;
      }
      if (route === 'settings_global') {
        setRoute('home');
        return true;
      }
      if (route === 'campaign') {
        if (tab !== 'play') {
          setTab('play');
          return true;
        }
        setRoute('home');
        return true;
      }
      if (route === 'new_campaign') {
        setRoute('home');
        return true;
      }
      return false; // On home screen, allow Android to exit normally
    });
    return () => sub.remove();
  }, [diceVisible, combatVisible, route, tab]);

  const genre = useMemo(
    () => (activeCampaign ? getEffectiveGenrePack(activeCampaign) : null),
    [activeCampaign]
  );

  const haptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (settings.enableHaptics && Platform.OS !== 'web') {
      Haptics.impactAsync(style).catch(() => {});
    }
  };

  const persistActive = async (updated: CampaignState) => {
    setActiveCampaign(updated);
    await saveCampaign(updated);
    setCampaigns((prev) => {
      const rest = prev.filter((c) => c.id !== updated.id);
      return [updated, ...rest];
    });
  };

  const handleUpdateSettings = async (next: AISettings) => {
    setSettings(next);
    await saveSettings(next);
  };

  const handleCreateCampaign = async (created: CampaignState) => {
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    await persistActive(created);
    setTab('play');
    setRoute('campaign');

    // If a live AI provider is configured, craft a brand-new, unique opening scene tailored to this character
    if (settings.provider !== 'offline_oracle' && settings.provider !== 'on_device_gguf') {
      const effGenre = getEffectiveGenrePack(created);
      setBusy(true);
      try {
        const opening = await generateDynamicOpening({
          campaign: created,
          genre: effGenre,
          settings,
        });
        if (opening) {
          const updated: CampaignState = JSON.parse(JSON.stringify(created));
          if (updated.chronicle[0]) {
            updated.chronicle[0].text = opening.narrative;
            updated.chronicle[0].suggestedActions = opening.suggestedActions;
          }
          if (opening.newNpc && opening.newNpc.length > 0) {
            const nn = opening.newNpc[0];
            if (!updated.npcs.some((n) => n.name.toLowerCase() === nn.name.toLowerCase())) {
              updated.npcs.push(
                discoverNewNpc(effGenre, updated.currentLocationId, updated.factions, 1, {
                  name: nn.name,
                  role: nn.role,
                  personality: nn.personality,
                  appearance: nn.appearance,
                  disposition: nn.disposition,
                  memory: nn.memory,
                })
              );
            }
          }
          await persistActive(updated);
        }
      } finally {
        setBusy(false);
      }
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    await deleteCampaign(id);
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (activeCampaign?.id === id) setActiveCampaign(null);
  };

  const handleSendAction = async (action: string) => {
    if (!activeCampaign || !genre || busy) return;
    haptic();
    setBusy(true);
    setStatusBanner(null);
    try {
      const { campaign: next, errorNote } = await processPlayerTurn({
        campaign: activeCampaign,
        playerAction: action,
        genre,
        settings,
      });
      if (errorNote) setStatusBanner(errorNote);
      await persistActive(next);
      if (next.activeCombat) setCombatVisible(true);
    } finally {
      setBusy(false);
    }
  };

  const handleTravel = async (locationId: string) => {
    if (!activeCampaign || !genre || busy) return;
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    const dest = activeCampaign.locations.find((l) => l.id === locationId);
    let next = travelToLocation(activeCampaign, locationId, genre);
    await persistActive(next);
    setTab('play');
    if (next.activeCombat) {
      setCombatVisible(true);
      return;
    }
    // If a live LLM is configured, immediately narrate arrival in-story instead of stopping at a dry arrival line
    if (dest && settings.provider !== 'offline_oracle' && settings.provider !== 'on_device_gguf') {
      setBusy(true);
      setStatusBanner(null);
      try {
        const res = await processPlayerTurn({
          campaign: next,
          playerAction: `Arrive at ${dest.name} and take in the scene`,
          genre,
          settings,
        });
        if (res.errorNote) setStatusBanner(res.errorNote);
        await persistActive(res.campaign);
        if (res.campaign.activeCombat) setCombatVisible(true);
      } finally {
        setBusy(false);
      }
    }
  };

  const handleRest = async () => {
    if (!activeCampaign || !genre) return;
    haptic();
    const next = restAtLocation(activeCampaign, genre);
    await persistActive(next);
  };

  const handleCombatAction = async (action: CombatActionType, targetId?: string) => {
    if (!activeCampaign || !genre) return;
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    const res = resolveCombatTurn(activeCampaign, genre, action, targetId);
    const updated = res.campaign;
    if (res.ended && res.summary) {
      updated.chronicle.push({
        id: makeId('chr'),
        turn: updated.turn,
        day: updated.day,
        role: 'gm',
        text: res.summary,
        badges: res.badges,
        timestamp: Date.now(),
      });
      setCombatVisible(false);
    }
    await persistActive(updated);
  };

  const handleToggleEquip = async (itemId: string) => {
    if (!activeCampaign) return;
    haptic();
    const copy: CampaignState = JSON.parse(JSON.stringify(activeCampaign));
    toggleEquipItem(copy.character, itemId);
    await persistActive(copy);
  };

  const handleUseItem = async (itemId: string) => {
    if (!activeCampaign) return;
    haptic();
    const copy: CampaignState = JSON.parse(JSON.stringify(activeCampaign));
    const note = useConsumableItem(copy.character, itemId);
    if (note) {
      copy.chronicle.push({
        id: makeId('chr'),
        turn: copy.turn,
        day: copy.day,
        role: 'system',
        text: note,
        timestamp: Date.now(),
      });
      await persistActive(copy);
    }
  };

  const handleChooseSubclass = async (subclassId: string) => {
    if (!activeCampaign) return;
    haptic(Haptics.ImpactFeedbackStyle.Heavy);
    const copy: CampaignState = JSON.parse(JSON.stringify(activeCampaign));
    if (chooseCharacterSubclass(copy.character, copy.genreId, subclassId)) {
      copy.chronicle.push({
        id: makeId('chr'),
        turn: copy.turn,
        day: copy.day,
        role: 'system',
        text: `You committed to the **${copy.character.subclassName}** subclass path! New abilities unlocked.`,
        badges: [{ type: 'level_up', label: `Subclass: ${copy.character.subclassName}` }],
        timestamp: Date.now(),
      });
      await persistActive(copy);
    }
  };

  const handleSpendStatPoint = async (statKey: string) => {
    if (!activeCampaign) return;
    haptic();
    const copy: CampaignState = JSON.parse(JSON.stringify(activeCampaign));
    if (spendCharacterStatPoint(copy.character, statKey)) {
      await persistActive(copy);
    }
  };

  const handleCraft = async (recipe: CraftingRecipe) => {
    if (!activeCampaign) return;
    haptic(Haptics.ImpactFeedbackStyle.Heavy);
    const copy: CampaignState = JSON.parse(JSON.stringify(activeCampaign));
    const item = craftRecipe(copy.character, recipe);
    if (item) {
      copy.chronicle.push({
        id: makeId('chr'),
        turn: copy.turn,
        day: copy.day,
        role: 'system',
        text: `Crafted ${item.name}! Added to your inventory.`,
        badges: [{ type: 'item', label: `Crafted: ${item.name}` }],
        timestamp: Date.now(),
      });
      await persistActive(copy);
      Alert.alert('Crafted!', `${item.name} has been added to your gear.`);
    }
  };

  const handleExportCampaign = async () => {
    if (!activeCampaign) return;
    const json = exportCampaignToJson(activeCampaign);
    try {
      if (Platform.OS === 'web') {
        Alert.alert('Campaign Export', json.slice(0, 600) + '...');
        return;
      }
      const fs: any = FileSystem;
      const baseDir = fs.cacheDirectory || fs.documentDirectory || '';
      const path = `${baseDir}worldforge_${activeCampaign.id}.json`;
      await FileSystem.writeAsStringAsync(path, json);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: 'application/json' });
      } else {
        Alert.alert('Saved', `Exported to ${path}`);
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Could not export save.');
    }
  };

  const handleImportCampaign = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const raw = await FileSystem.readAsStringAsync(res.assets[0].uri);
      const imported = importCampaignFromJson(raw);
      await persistActive(imported);
      setTab('play');
      setRoute('campaign');
      Alert.alert('Imported!', `Loaded "${imported.title}" successfully.`);
    } catch (err: any) {
      Alert.alert('Import Error', err?.message || 'Invalid WorldForge save file.');
    }
  };

  const bgColor = route === 'campaign' && genre ? genre.theme.bg : '#0B0D14';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgColor }]} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      {route === 'home' && (
        <HomeScreen
          campaigns={campaigns}
          settings={settings}
          onSelectCampaign={(c) => {
            setActiveCampaign(c);
            setTab('play');
            setRoute('campaign');
          }}
          onNewCampaign={() => setRoute('new_campaign')}
          onDeleteCampaign={handleDeleteCampaign}
          onImportCampaign={handleImportCampaign}
          onOpenSettings={() => setRoute('settings_global')}
        />
      )}

      {route === 'new_campaign' && (
        <NewCampaignScreen
          onCancel={() => setRoute('home')}
          onCreated={handleCreateCampaign}
        />
      )}

      {route === 'settings_global' && (
        <SettingsScreen
          settings={settings}
          showBackButton
          onChangeSettings={handleUpdateSettings}
          onBack={() => setRoute('home')}
        />
      )}

      {route === 'campaign' && activeCampaign && genre && (
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            {tab === 'play' && (
              <PlayScreen
                campaign={activeCampaign}
                genre={genre}
                busy={busy}
                statusBanner={statusBanner}
                onSendAction={handleSendAction}
                onTravel={handleTravel}
                onRest={handleRest}
                onOpenDice={() => setDiceVisible(true)}
                onOpenCombat={() => setCombatVisible(true)}
                onBackHome={() => setRoute('home')}
              />
            )}
            {tab === 'map' && (
              <MapScreen
                campaign={activeCampaign}
                genre={genre}
                onTravel={handleTravel}
                onMudCommand={(cmd) => {
                  setTab('play');
                  handleSendAction(cmd);
                }}
              />
            )}
            {tab === 'hero' && (
              <CharacterScreen
                campaign={activeCampaign}
                genre={genre}
                onToggleEquip={handleToggleEquip}
                onUseItem={handleUseItem}
                onCraft={handleCraft}
                onChooseSubclass={handleChooseSubclass}
                onSpendStatPoint={handleSpendStatPoint}
              />
            )}
            {tab === 'codex' && <CodexScreen campaign={activeCampaign} genre={genre} />}
            {tab === 'ai' && (
              <SettingsScreen
                settings={settings}
                theme={genre.theme}
                hasActiveCampaign
                onChangeSettings={handleUpdateSettings}
                onExportCampaign={handleExportCampaign}
              />
            )}
          </View>

          {/* Bottom Tab Bar (hidden while keyboard is open so typing stays cleanly visible) */}
          {!keyboardOpen && (
          <View
            style={[
              styles.tabBar,
              { backgroundColor: genre.theme.surface, borderColor: genre.theme.border },
            ]}
          >
            {(
              [
                { id: 'play', label: 'Play', icon: 'chatbubbles' },
                { id: 'map', label: 'Map', icon: 'map' },
                { id: 'hero', label: 'Hero', icon: 'person' },
                { id: 'codex', label: 'Codex', icon: 'book' },
                { id: 'ai', label: 'AI', icon: 'hardware-chip' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    haptic();
                    setTab(item.id);
                  }}
                  style={styles.tabItem}
                >
                  <Ionicons
                    name={(active ? item.icon : `${item.icon}-outline`) as any}
                    size={20}
                    color={active ? genre.theme.accent : genre.theme.textMuted}
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      { color: active ? genre.theme.accent : genre.theme.textMuted },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          )}

          <DiceTrayModal
            visible={diceVisible}
            onClose={() => setDiceVisible(false)}
            genre={genre}
            character={activeCampaign.character}
          />

          <CombatModal
            visible={combatVisible}
            combat={activeCampaign.activeCombat}
            character={activeCampaign.character}
            genre={genre}
            onAction={handleCombatAction}
            onMinimize={() => setCombatVisible(false)}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <WorldForgeRoot />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: { fontSize: 10, fontWeight: '800' },
});
