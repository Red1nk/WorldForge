# WorldForge

**WorldForge** is a solo-first, mobile-native **Dynamic Discovery Tabletop RPG** built with React Native (Expo) + TypeScript + SQLite, designed to cost the player **\$0 forever**.

## Features
- **Dynamic Discovery System:**
  - **Emergent World Graph:** Locations, NPCs, rumors, secrets, quests, factions, and lore are discovered dynamically as you play and permanently saved to your phone's local SQLite database.
  - **Dynamic Context Retrieval:** Every turn retrieves only the relevant local entities, NPC memories, active quests, faction standings, and ticking World Clocks—keeping prompts lean so campaigns stay coherent across hundreds of sessions.
  - **Interactive Fog-of-War Map:** Tap nodes to inspect rumors, NPCs, danger levels, and travel across your expanding frontier.
- **10 Complete Genre Packs (each with custom UI theme, stats, resources, archetypes, loot, enemies & crafting):**
  1. Dark Fantasy (*Iron & Ash*)
  2. Cyberpunk (*Chrome & Rain*)
  3. Sci-Fi & Space Opera (*Voidfarer*)
  4. Cosmic & Survival Horror (*The Pale Veil*)
  5. Post-Apocalyptic (*Rust & Rad*)
  6. Western & Frontier (*Dust & Lead*)
  7. Superhero (*Apex City*)
  8. Historical Intrigue (*Crown & Dagger*)
  9. Noir & Detective Mystery (*Velvet & Smoke*)
  10. Custom World Builder (*Forge Your Own Genre*)
- **5 GM Personas:** Including the sharp-tongued **Gritty Tavern GM** plus *Iron & Blood*, *Grand Chronicler*, *Rain & Ash Noir*, and *Wildcard Weaver*.
- **\$0 Hybrid AI Engine:**
  - **Offline Procedural Oracle:** Plays immediately out of the box with zero API keys or internet.
  - **Google Gemini Free API (BYOK):** Paste your free key from Google AI Studio.
  - **Groq Free API (BYOK):** Ultra-fast Llama 3.3 70B / Qwen free tier.
  - **Desktop / LAN Ollama Bridge:** Connect over Wi-Fi to Ollama/LM Studio on your PC.
  - **On-Device Local GGUF Catalog:** Staged for `llama.rn` native local inference (Gemma 4B, Qwen 3, Phi-4 Mini, Llama 3.2 3B).
- **Portable JSON Save Export/Import:** Ready for future desktop client sync.

## Getting the Android `.apk` on Your Phone via GitHub
1. Push this repository to GitHub (`main` branch).
2. GitHub Actions (`.github/workflows/build-apk.yml`) will automatically typecheck, run engine tests, prebuild Android, compile `app-release.apk`, and publish it to **GitHub Releases**.
3. Open your repo's **Releases** page on your Android phone and tap `app-release.apk` to download and install.

## iOS Builds (from Windows)
Use Expo EAS (`npx eas-cli build -p ios --profile preview`) with the included `eas.json`—no Mac required.

## Local Development
```bash
npm install
npx expo start
```
