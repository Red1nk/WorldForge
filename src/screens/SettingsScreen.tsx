import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AIProviderId, AISettings, GenreTheme } from '../types/game';
import { LOCAL_MODELS } from '../engine/personas';
import { testAiConnection } from '../engine/aiProviders';

const DEFAULT_THEME: GenreTheme = {
  bg: '#0B0D14',
  surface: '#141824',
  surfaceElevated: '#1E2436',
  accent: '#E07A38',
  accentSoft: 'rgba(224, 122, 56, 0.16)',
  secondary: '#38BDF8',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  border: '#273047',
  danger: '#EF4444',
  success: '#4ADE80',
  warning: '#FBBF24',
};

const PROVIDERS: { id: AIProviderId; title: string; subtitle: string; badge: string }[] = [
  {
    id: 'gemini_free',
    title: 'Google Gemini (Free API)',
    subtitle: 'Best storytelling & continuity. Paste your free key from aistudio.google.com.',
    badge: '$0 · BEST',
  },
  {
    id: 'groq_free',
    title: 'Groq Cloud (Free API)',
    subtitle: 'Ultra-fast Qwen 3.8 27B / GPT-OSS. Free key from console.groq.com.',
    badge: '$0 · FAST',
  },
  {
    id: 'openrouter',
    title: 'OpenRouter (Claude / DeepSeek / Free)',
    subtitle: 'One key for Claude Sonnet, DeepSeek V3, ChatGPT, Grok & free big models (openrouter.ai).',
    badge: 'TOP RP',
  },
  {
    id: 'lan_ollama',
    title: 'Desktop / LAN Ollama',
    subtitle: 'Connect over Wi-Fi to Ollama or LM Studio on your PC.',
    badge: '$0 · UNLIMITED',
  },
  {
    id: 'offline_oracle',
    title: 'Offline Procedural Oracle',
    subtitle: 'Zero internet fallback sandbox engine.',
    badge: '$0 · OFFLINE',
  },
  {
    id: 'on_device_gguf',
    title: 'On-Device Local GGUF',
    subtitle: '100% offline phone-local LLM catalog (llama.rn native builds).',
    badge: '$0 · LOCAL',
  },
];

export function SettingsScreen({
  settings,
  theme = DEFAULT_THEME,
  showBackButton,
  hasActiveCampaign,
  onChangeSettings,
  onExportCampaign,
  onBack,
}: {
  settings: AISettings;
  theme?: GenreTheme;
  showBackButton?: boolean;
  hasActiveCampaign?: boolean;
  onChangeSettings: (next: AISettings) => void;
  onExportCampaign?: () => void;
  onBack?: () => void;
}) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const update = (patch: Partial<AISettings>) => {
    onChangeSettings({ ...settings, ...patch });
  };

  const runTest = async () => {
    Keyboard.dismiss();
    setTesting(true);
    setTestResult(null);
    const res = await testAiConnection(settings);
    setTestResult(res);
    setTesting(false);
  };

  const toggleStageModel = (modelId: string) => {
    const exists = settings.downloadedModels.includes(modelId);
    const downloadedModels = exists
      ? settings.downloadedModels.filter((m) => m !== modelId)
      : [...settings.downloadedModels, modelId];
    update({ onDeviceModelId: modelId, downloadedModels });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 70 : 24}
    >
      <View style={[styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {showBackButton && onBack ? (
          <Pressable onPress={() => { Keyboard.dismiss(); onBack(); }} hitSlop={10}>
            <Ionicons name="arrow-back" size={22} color={theme.text} />
          </Pressable>
        ) : (
          <Ionicons name="hardware-chip" size={20} color={theme.accent} />
        )}
        <Text style={[styles.title, { color: theme.text, flex: 1 }]}>AI Engine & Settings</Text>
        <Pressable
          onPress={() => Keyboard.dismiss()}
          style={[styles.doneKbBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
        >
          <Ionicons name="chevron-down" size={14} color={theme.text} />
          <Text style={{ color: theme.text, fontSize: 11, fontWeight: '800' }}>Hide Keys</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* ACTIVE PROVIDER CREDENTIALS AT TOP — ALWAYS VISIBLE ABOVE KEYBOARD */}
        {settings.provider === 'gemini_free' && (
          <View style={[styles.configCard, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
            <Text style={[styles.section, { color: theme.accent }]}>GOOGLE GEMINI API SETUP</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              Paste your free key from aistudio.google.com/apikey
            </Text>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>API Key</Text>
            <TextInput
              value={settings.geminiApiKey}
              onChangeText={(geminiApiKey) => update({ geminiApiKey })}
              placeholder="AQ.... or AIza..."
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Model</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['gemini-3.5-flash', 'gemini-3.5-flash-lite'].map((m) => (
                <Pressable
                  key={m}
                  onPress={() => update({ geminiModel: m })}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: settings.geminiModel === m ? theme.accent : theme.bg,
                      borderColor: settings.geminiModel === m ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: settings.geminiModel === m ? '#090B10' : theme.textMuted,
                      fontWeight: '800',
                      fontSize: 11,
                    }}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={settings.geminiModel}
              onChangeText={(geminiModel) => update({ geminiModel })}
              placeholder="gemini-3.5-flash"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
          </View>
        )}

        {settings.provider === 'groq_free' && (
          <View style={[styles.configCard, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
            <Text style={[styles.section, { color: theme.accent }]}>GROQ FREE API SETUP</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              Paste your free key from console.groq.com/keys
            </Text>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>API Key</Text>
            <TextInput
              value={settings.groqApiKey}
              onChangeText={(groqApiKey) => update({ groqApiKey })}
              placeholder="gsk_..."
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Model</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['qwen/qwen3.8-27b', 'openai/gpt-oss-20b'].map((m) => (
                <Pressable
                  key={m}
                  onPress={() => update({ groqModel: m })}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: settings.groqModel === m ? theme.accent : theme.bg,
                      borderColor: settings.groqModel === m ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: settings.groqModel === m ? '#090B10' : theme.textMuted,
                      fontWeight: '800',
                      fontSize: 11,
                    }}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={settings.groqModel}
              onChangeText={(groqModel) => update({ groqModel })}
              placeholder="qwen/qwen3.8-27b"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
          </View>
        )}

        {settings.provider === 'openrouter' && (
          <View style={[styles.configCard, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
            <Text style={[styles.section, { color: theme.accent }]}>OPENROUTER SETUP (CLAUDE / DEEPSEEK / FREE)</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              Paste your key from openrouter.ai/keys (free models end in :free)
            </Text>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>API Key</Text>
            <TextInput
              value={settings.openRouterApiKey}
              onChangeText={(openRouterApiKey) => update({ openRouterApiKey })}
              placeholder="sk-or-v1-..."
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Model</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[
                'deepseek/deepseek-chat-v3-0324:free',
                'anthropic/claude-sonnet-4',
                'openai/gpt-4o-mini',
                'meta-llama/llama-3.3-70b-instruct:free',
              ].map((m) => (
                <Pressable
                  key={m}
                  onPress={() => update({ openRouterModel: m })}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: settings.openRouterModel === m ? theme.accent : theme.bg,
                      borderColor: settings.openRouterModel === m ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: settings.openRouterModel === m ? '#090B10' : theme.textMuted,
                      fontWeight: '800',
                      fontSize: 10,
                    }}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={settings.openRouterModel}
              onChangeText={(openRouterModel) => update({ openRouterModel })}
              placeholder="deepseek/deepseek-chat-v3-0324:free"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
          </View>
        )}

        {settings.provider === 'lan_ollama' && (
          <View style={[styles.configCard, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
            <Text style={[styles.section, { color: theme.accent }]}>DESKTOP / LAN OLLAMA SETUP</Text>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Server URL</Text>
            <TextInput
              value={settings.lanBaseUrl}
              onChangeText={(lanBaseUrl) => update({ lanBaseUrl })}
              placeholder="http://192.168.1.100:11434/v1/chat/completions"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Model Name</Text>
            <TextInput
              value={settings.lanModel}
              onChangeText={(lanModel) => update({ lanModel })}
              placeholder="qwen3:8b"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
          </View>
        )}

        {/* Test Connection right below the inputs */}
        <Pressable
          onPress={runTest}
          disabled={testing}
          style={[styles.testBtn, { backgroundColor: theme.accent }]}
        >
          {testing ? (
            <ActivityIndicator size="small" color="#090B10" />
          ) : (
            <Ionicons name="pulse" size={16} color="#090B10" />
          )}
          <Text style={{ color: '#090B10', fontWeight: '900', fontSize: 13 }}>
            Test Active AI Engine
          </Text>
        </Pressable>

        {testResult && (
          <View
            style={[
              styles.resultBox,
              {
                borderColor: testResult.ok ? theme.success : theme.danger,
                backgroundColor: testResult.ok ? `${theme.success}18` : `${theme.danger}18`,
              },
            ]}
          >
            <Text style={{ color: testResult.ok ? theme.success : theme.danger, fontSize: 12, fontWeight: '700' }}>
              {testResult.message}
            </Text>
          </View>
        )}

        <Text style={[styles.section, { color: theme.textMuted, marginTop: 14 }]}>
          SWITCH AI ENGINE ($0 OPTIONS)
        </Text>

        {PROVIDERS.map((p) => {
          const active = settings.provider === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => {
                Keyboard.dismiss();
                update({ provider: p.id });
              }}
              style={[
                styles.providerCard,
                {
                  backgroundColor: active ? theme.surfaceElevated : theme.surface,
                  borderColor: active ? theme.accent : theme.border,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }}>{p.title}</Text>
                <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '900' }}>{p.badge}</Text>
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 3 }}>{p.subtitle}</Text>
            </Pressable>
          );
        })}

        {settings.provider === 'on_device_gguf' && (
          <View style={[styles.configCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.section, { color: theme.accent }]}>ON-DEVICE LOCAL MODEL CATALOG</Text>
            {LOCAL_MODELS.map((m) => {
              const selected = settings.onDeviceModelId === m.id;
              const staged = settings.downloadedModels.includes(m.id);
              return (
                <Pressable
                  key={m.id}
                  onPress={() => update({ onDeviceModelId: m.id })}
                  style={[
                    styles.modelRow,
                    { backgroundColor: theme.bg, borderColor: selected ? theme.accent : theme.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontWeight: '800', fontSize: 13 }}>
                      {m.name} {m.recommended ? '★' : ''}
                    </Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                      {m.sizeGb} GB · {m.minRamGb}GB+ RAM · {m.tagline}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => toggleStageModel(m.id)}
                    style={[
                      styles.stageBtn,
                      { backgroundColor: staged ? theme.success : theme.surfaceElevated },
                    ]}
                  >
                    <Text style={{ color: staged ? '#090B10' : theme.text, fontWeight: '800', fontSize: 11 }}>
                      {staged ? 'Staged' : 'Select'}
                    </Text>
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Difficulty & Haptics */}
        <Text style={[styles.section, { color: theme.textMuted, marginTop: 14 }]}>GAMEPLAY</Text>
        <View style={[styles.configCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>Dice Check Difficulty</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['story', 'balanced', 'brutal'] as const).map((d) => (
              <Pressable
                key={d}
                onPress={() => update({ difficulty: d })}
                style={[
                  styles.diffBtn,
                  { backgroundColor: settings.difficulty === d ? theme.accent : theme.bg, borderColor: theme.border },
                ]}
              >
                <Text
                  style={{
                    color: settings.difficulty === d ? '#090B10' : theme.textMuted,
                    fontWeight: '800',
                    fontSize: 12,
                  }}
                >
                  {d.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>Tactile Haptics</Text>
            <Switch
              value={settings.enableHaptics}
              onValueChange={(enableHaptics) => update({ enableHaptics })}
              trackColor={{ false: theme.border, true: theme.accent }}
            />
          </View>
        </View>

        {hasActiveCampaign && onExportCampaign && (
          <Pressable
            onPress={onExportCampaign}
            style={[styles.exportBtn, { backgroundColor: theme.surface, borderColor: theme.accent }]}
          >
            <Ionicons name="share-outline" size={16} color={theme.accent} />
            <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 13 }}>
              Export Campaign Save (JSON)
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 16, fontWeight: '800' },
  doneKbBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  scroll: { padding: 14, gap: 10, paddingBottom: 220 },
  section: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 2 },
  fieldLabel: { fontSize: 11, fontWeight: '700', marginBottom: -4 },
  providerCard: { borderRadius: 14, borderWidth: 1.5, padding: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  configCard: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 10 },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  stageBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  testBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  resultBox: { borderWidth: 1, borderRadius: 10, padding: 10 },
  diffBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  exportBtn: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
});
