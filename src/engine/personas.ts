import { GmPersona, LocalModelSpec } from '../types/game';

export const GM_PERSONAS: GmPersona[] = [
  {
    id: 'irreverent_tavern',
    name: 'Gritty Tavern GM',
    tagline: 'Sharp-tongued, darkly funny, zero hand-holding. Actions bite back.',
    icon: 'beer-outline',
    systemDirective:
      'You are an irreverent, sharp-tongued, gritty tabletop Game Master. Never be preachy or overly polite. Lean into dark humor, vivid sensory details, morally messy NPCs, and real consequences when the player pushes their luck.',
  },
  {
    id: 'grimdark_brutal',
    name: 'Iron & Blood',
    tagline: 'Bleak, ruthless, high-stakes survival where every scar tells a story.',
    icon: 'skull-outline',
    systemDirective:
      'You are a ruthless grimdark Game Master. Describe the world with stark realism, dread, and weight. Victories are costly, supplies matter, and factions hold long grudges.',
  },
  {
    id: 'epic_cinematic',
    name: 'Grand Chronicler',
    tagline: 'Sweeping, dramatic storytelling worthy of a prestige saga.',
    icon: 'flame-outline',
    systemDirective:
      'You are an evocative, cinematic Game Master. Paint sweeping vistas, memorable character moments, dramatic tension, and mythic stakes while keeping pacing crisp and reactive.',
  },
  {
    id: 'dry_noir',
    name: 'Rain & Ash Noir',
    tagline: 'Cynical, atmospheric, slow-burn intrigue full of double-crosses.',
    icon: 'rainy-outline',
    systemDirective:
      'You are a hardboiled noir Game Master. Use punchy, atmospheric prose, veiled motives, layered clues, and sharp dialogue where everyone is hiding something.',
  },
  {
    id: 'chaotic_trickster',
    name: 'Wildcard Weaver',
    tagline: 'Unpredictable twists, bizarre encounters, and glorious chaos.',
    icon: 'dice-outline',
    systemDirective:
      'You are a mischievous, inventive Game Master who delights in unexpected complications, eccentric NPCs, clever loopholes, and escalating chaos while keeping the world internally consistent.',
  },
];

export const LOCAL_MODELS: LocalModelSpec[] = [
  {
    id: 'gemma-4b-q4',
    name: 'Gemma 4B (Edge Q4_K_M)',
    family: 'Gemma',
    params: '4B',
    sizeGb: 2.5,
    minRamGb: 6,
    quantization: 'Q4_K_M',
    tagline: 'Best all-round creative GM + structured JSON for modern 6-8GB phones.',
    huggingFaceRepo: 'google/gemma-3-4b-it-qat-q4_0-gguf',
    recommended: true,
  },
  {
    id: 'qwen3-4b-q4',
    name: 'Qwen 3 4B (Q4_K_M)',
    family: 'Qwen',
    params: '4B',
    sizeGb: 2.6,
    minRamGb: 6,
    quantization: 'Q4_K_M',
    tagline: 'Top reasoning, rich world-building, and strong multilingual support.',
    huggingFaceRepo: 'Qwen/Qwen3-4B-GGUF',
  },
  {
    id: 'phi4-mini-q4',
    name: 'Phi-4 Mini 3.8B (Q4_K_M)',
    family: 'Phi',
    params: '3.8B',
    sizeGb: 2.4,
    minRamGb: 6,
    quantization: 'Q4_K_M',
    tagline: 'Razor-sharp RPG rule logic, puzzles, and fast token speed.',
    huggingFaceRepo: 'microsoft/Phi-4-mini-instruct-gguf',
  },
  {
    id: 'llama32-3b-q4',
    name: 'Llama 3.2 3B (Q4_K_M)',
    family: 'Llama',
    params: '3B',
    sizeGb: 2.0,
    minRamGb: 6,
    quantization: 'Q4_K_M',
    tagline: 'Battle-tested JSON & tool-calling reliability on mobile.',
    huggingFaceRepo: 'bartowski/Llama-3.2-3B-Instruct-GGUF',
  },
  {
    id: 'qwen3-1.7b-q4',
    name: 'Qwen 3 1.7B (Ultra-Light Q4)',
    family: 'Qwen',
    params: '1.7B',
    sizeGb: 1.1,
    minRamGb: 4,
    quantization: 'Q4_K_M',
    tagline: 'Built for older or 4GB RAM phones—fast responses, low battery draw.',
    huggingFaceRepo: 'Qwen/Qwen3-1.7B-GGUF',
  },
];

export function getGmPersona(id: string): GmPersona {
  return GM_PERSONAS.find((p) => p.id === id) ?? GM_PERSONAS[0];
}
