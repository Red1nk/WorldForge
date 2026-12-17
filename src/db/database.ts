import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AISettings, CampaignState } from '../types/game';
import { DEFAULT_AI_SETTINGS } from '../engine/defaults';

export { DEFAULT_AI_SETTINGS };

const SETTINGS_KEY = 'worldforge_ai_settings_v1';
const CAMPAIGNS_FALLBACK_KEY = 'worldforge_campaigns_v1';

// Lazy SQLite handle so tests / web work cleanly without native SQLite binary
let sqliteDb: any = null;
let sqliteInitAttempted = false;

async function getSqliteDb(): Promise<any | null> {
  if (Platform.OS === 'web') return null;
  if (sqliteDb) return sqliteDb;
  if (sqliteInitAttempted) return null;
  sqliteInitAttempted = true;
  try {
    // Dynamic require avoids breaking Node-based unit tests
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const SQLite = require('expo-sqlite');
    if (SQLite && typeof SQLite.openDatabaseAsync === 'function') {
      const db = await SQLite.openDatabaseAsync('worldforge.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS campaigns (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          genre_id TEXT NOT NULL,
          turn INTEGER NOT NULL,
          day INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          payload TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
      sqliteDb = db;
      return sqliteDb;
    }
  } catch {
    // Fallback to AsyncStorage
  }
  return null;
}

function migrateSettings(raw: Partial<AISettings>): AISettings {
  const merged = { ...DEFAULT_AI_SETTINGS, ...raw };
  if (merged.geminiModel === 'gemini-2.5-flash') {
    merged.geminiModel = 'gemini-3.5-flash-lite';
  }
  if (merged.groqModel === 'llama-3.3-70b-versatile') {
    merged.groqModel = 'qwen/qwen3.8-27b';
  }
  if (
    merged.openRouterModel === 'deepseek/deepseek-chat-v3-0324:free' ||
    merged.openRouterModel === 'meta-llama/llama-3.3-70b-instruct:free'
  ) {
    merged.openRouterModel = 'openrouter/free';
  }
  return merged;
}

export async function loadSettings(): Promise<AISettings> {
  const db = await getSqliteDb();
  if (db) {
    try {
      const row = await db.getFirstAsync(
        'SELECT value FROM app_settings WHERE key = ?',
        [SETTINGS_KEY]
      );
      if (row?.value) {
        return migrateSettings(JSON.parse(row.value));
      }
    } catch {
      // fall through
    }
  }
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (raw) return migrateSettings(JSON.parse(raw));
  } catch {
    // ignore
  }
  return { ...DEFAULT_AI_SETTINGS };
}

export async function saveSettings(settings: AISettings): Promise<void> {
  const json = JSON.stringify(settings);
  const db = await getSqliteDb();
  if (db) {
    await db.runAsync(
      'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
      [SETTINGS_KEY, json]
    );
    return;
  }
  await AsyncStorage.setItem(SETTINGS_KEY, json);
}

export async function listCampaigns(): Promise<CampaignState[]> {
  const db = await getSqliteDb();
  if (db) {
    const rows = await db.getAllAsync(
      'SELECT payload FROM campaigns ORDER BY updated_at DESC'
    );
    return rows.map((r: { payload: string }) => JSON.parse(r.payload) as CampaignState);
  }
  try {
    const raw = await AsyncStorage.getItem(CAMPAIGNS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CampaignState[];
    return parsed.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function saveCampaign(campaign: CampaignState): Promise<void> {
  const updated: CampaignState = { ...campaign, updatedAt: Date.now() };
  const payload = JSON.stringify(updated);
  const db = await getSqliteDb();
  if (db) {
    await db.runAsync(
      `INSERT OR REPLACE INTO campaigns (id, title, genre_id, turn, day, updated_at, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [updated.id, updated.title, updated.genreId, updated.turn, updated.day, updated.updatedAt, payload]
    );
    return;
  }
  const existing = await listCampaigns();
  const filtered = existing.filter((c) => c.id !== updated.id);
  filtered.unshift(updated);
  await AsyncStorage.setItem(CAMPAIGNS_FALLBACK_KEY, JSON.stringify(filtered));
}

export async function deleteCampaign(id: string): Promise<void> {
  const db = await getSqliteDb();
  if (db) {
    await db.runAsync('DELETE FROM campaigns WHERE id = ?', [id]);
    return;
  }
  const existing = await listCampaigns();
  const filtered = existing.filter((c) => c.id !== id);
  await AsyncStorage.setItem(CAMPAIGNS_FALLBACK_KEY, JSON.stringify(filtered));
}

export function exportCampaignToJson(campaign: CampaignState): string {
  return JSON.stringify(
    {
      format: 'worldforge_campaign_v1',
      exportedAt: Date.now(),
      campaign,
    },
    null,
    2
  );
}

export function importCampaignFromJson(raw: string): CampaignState {
  const parsed = JSON.parse(raw);
  const campaign: CampaignState = parsed?.campaign ?? parsed;
  if (!campaign || !campaign.id || !campaign.character || !Array.isArray(campaign.locations)) {
    throw new Error('Invalid WorldForge campaign save file.');
  }
  return {
    ...campaign,
    updatedAt: Date.now(),
  };
}
