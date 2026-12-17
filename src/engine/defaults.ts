import { AISettings } from '../types/game';

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'offline_oracle',
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  groqApiKey: '',
  groqModel: 'qwen/qwen3.8-27b',
  openRouterApiKey: '',
  openRouterModel: 'deepseek/deepseek-chat-v3-0324:free',
  lanBaseUrl: 'http://192.168.1.100:11434/v1/chat/completions',
  lanModel: 'qwen3:8b',
  onDeviceModelId: 'gemma-4b-q4',
  downloadedModels: [],
  difficulty: 'balanced',
  enableHaptics: true,
};
