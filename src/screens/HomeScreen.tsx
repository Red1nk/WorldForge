import React from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AISettings, CampaignState } from '../types/game';
import { getEffectiveGenrePack } from '../engine/genres';
import appConfig from '../../app.json';

const APP_VERSION = appConfig.expo.version;

const PROVIDER_LABELS: Record<AISettings['provider'], string> = {
  offline_oracle: 'Offline Oracle ($0)',
  gemini_free: 'Gemini Free API',
  groq_free: 'Groq Free API',
  openrouter: 'OpenRouter AI',
  lan_ollama: 'Desktop LAN Ollama',
  on_device_gguf: 'On-Device GGUF',
};

export function HomeScreen({
  campaigns,
  settings,
  onSelectCampaign,
  onNewCampaign,
  onDeleteCampaign,
  onImportCampaign,
  onOpenSettings,
}: {
  campaigns: CampaignState[];
  settings: AISettings;
  onSelectCampaign: (c: CampaignState) => void;
  onNewCampaign: () => void;
  onDeleteCampaign: (id: string) => void;
  onImportCampaign: () => void;
  onOpenSettings: () => void;
}) {
  const confirmDelete = (c: CampaignState) => {
    Alert.alert('Delete Campaign', `Permanently delete "${c.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDeleteCampaign(c.id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero Header */}
        <View style={styles.hero}>
          <View style={styles.logoBadge}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="cover"
            />
          </View>
          <Text style={styles.brandTitle}>WORLDFORGE</Text>
          <Text style={styles.brandSub}>
            Solo MUD & Tabletop RPG · 10 Genres · v{APP_VERSION}
          </Text>

          <Pressable onPress={onOpenSettings} style={styles.providerPill}>
            <View style={styles.liveDot} />
            <Text style={styles.providerPillText}>
              AI Engine: {PROVIDER_LABELS[settings.provider]}
            </Text>
            <Ionicons name="settings-outline" size={14} color="#9CA3AF" />
          </Pressable>
        </View>

        {/* Primary CTA */}
        <Pressable onPress={onNewCampaign} style={styles.primaryCta}>
          <Ionicons name="sparkles" size={20} color="#0B0D14" />
          <Text style={styles.primaryCtaText}>Forge New World</Text>
        </Pressable>

        <View style={styles.secondaryRow}>
          <Pressable onPress={onImportCampaign} style={styles.secondaryBtn}>
            <Ionicons name="download-outline" size={16} color="#CBD5E1" />
            <Text style={styles.secondaryBtnText}>Import Save</Text>
          </Pressable>
          <Pressable onPress={onOpenSettings} style={styles.secondaryBtn}>
            <Ionicons name="hardware-chip-outline" size={16} color="#CBD5E1" />
            <Text style={styles.secondaryBtnText}>AI & Models</Text>
          </Pressable>
        </View>

        {/* Campaign List */}
        <Text style={styles.sectionTitle}>
          YOUR CHRONICLES ({campaigns.length})
        </Text>

        {campaigns.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="compass-outline" size={36} color="#475569" />
            <Text style={styles.emptyTitle}>No Worlds Forged Yet</Text>
            <Text style={styles.emptyDesc}>
              Choose from Fantasy (LuminariMUD), Cyberpunk (AwakeMUD), DBZ MUD, Zoids, Pokémon (Kanto & Johto), Sci-Fi, Cosmic Horror, Post-Apocalyptic, Superheroes, or Custom World.
            </Text>
          </View>
        ) : (
          campaigns.map((c) => {
            const genre = getEffectiveGenrePack(c);
            const loc = c.locations.find((l) => l.id === c.currentLocationId);
            return (
              <Pressable
                key={c.id}
                onPress={() => onSelectCampaign(c)}
                style={[styles.campaignCard, { borderColor: `${genre.theme.accent}55` }]}
              >
                <View style={styles.cardTop}>
                  <View style={[styles.genreTag, { backgroundColor: genre.theme.accentSoft }]}>
                    <Ionicons name={genre.icon as any} size={13} color={genre.theme.accent} />
                    <Text style={[styles.genreTagText, { color: genre.theme.accent }]}>
                      {genre.name}
                    </Text>
                  </View>
                  <Pressable onPress={() => confirmDelete(c)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={16} color="#64748B" />
                  </Pressable>
                </View>

                <Text style={styles.campaignTitle}>{c.title}</Text>
                <Text style={styles.campaignMeta}>
                  {c.character.name} · Lv.{c.character.level} {c.character.archetypeName}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.footerItem}>
                    Day {c.day} ({c.timeOfDay}) · Turn {c.turn}
                  </Text>
                  <Text style={styles.footerItem}>
                    {c.locations.length} Sites · {c.npcs.length} NPCs
                  </Text>
                </View>
                {loc && (
                  <Text style={styles.locLine} numberOfLines={1}>
                    📍 {loc.name}
                  </Text>
                )}
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D14' },
  scroll: { padding: 20, paddingBottom: 40 },
  hero: { alignItems: 'center', marginTop: 12, marginBottom: 22 },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#0B0D14',
    borderWidth: 1.5,
    borderColor: 'rgba(224, 122, 56, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 10,
  },
  logoImage: { width: 72, height: 72 },
  brandTitle: {
    color: '#F8FAFC',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 3,
  },
  brandSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  providerPill: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#151926',
    borderWidth: 1,
    borderColor: '#262E42',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ADE80' },
  providerPillText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  primaryCta: {
    backgroundColor: '#E07A38',
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  primaryCtaText: { color: '#0B0D14', fontSize: 16, fontWeight: '900' },
  secondaryRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#151926',
    borderWidth: 1,
    borderColor: '#262E42',
    borderRadius: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  secondaryBtnText: { color: '#CBD5E1', fontSize: 13, fontWeight: '700' },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: '#131722',
    borderWidth: 1,
    borderColor: '#1E2536',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { color: '#E2E8F0', fontSize: 16, fontWeight: '800' },
  emptyDesc: { color: '#94A3B8', fontSize: 13, textAlign: 'center', lineHeight: 19 },
  campaignCard: {
    backgroundColor: '#131722',
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    gap: 5,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  genreTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  genreTagText: { fontSize: 11, fontWeight: '800' },
  campaignTitle: { color: '#F8FAFC', fontSize: 17, fontWeight: '800', marginTop: 2 },
  campaignMeta: { color: '#CBD5E1', fontSize: 13, fontWeight: '600' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  footerItem: { color: '#94A3B8', fontSize: 11 },
  locLine: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
});
