import { AISettings } from '../types/game';

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'offline_oracle',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  groqApiKey: '',
  groqModel: 'llama-3.3-70b-versatile',
  lanBaseUrl: 'http://192.168.1.100:11434/v1/chat/completions',
  lanModel: 'qwen3:8b',
  onDeviceModelId: 'gemma-4b-q4',
  downloadedModels: [],
  difficulty: 'balanced',
  enableHaptics: true,
};
