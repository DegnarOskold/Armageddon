# Battle for Armageddon (1992) — iPhone 17 PWA Remake

A personal-use, offline-capable Progressive Web App (PWA) remake of Games Workshop's **1992 *Battle for Armageddon*** strategic board game (Imperium of Man vs. Ork Heuristic AI), designed for portrait one-handed play on iPhone 17.

## Install on iPhone 17
1. Open the GitHub Pages URL (`https://degnaroskold.github.io/Armageddon/`) in **Safari** on your iPhone 17.
2. Tap the **Share** button → **Add to Home Screen**.
3. Launch **Armageddon 92** from your Home Screen for fullscreen, offline play with persistent campaign auto-save.

## Features
- **Complete 1992 Base Box**: All **145 counters** (70 Imperial, 17 Hives/Factories/Track Markers, 58 Orks across Goffs, Evil Sunz, and Bad Moons) and all **24 cards** (12 Strategy + 12 Special).
- **Full 1992 Rules Engine**: 8 turns × 6 segments, First Turn Surprise, exact CRT (`1:4`–`7:1`), River `-1`, Fortification `×2`, Commissar Yarrick ignore-retreats, Dante & Ghazghkull rerolls, Space Marine Chapter → Detachment flips, 4-box Production Track, Turn 3 Space Marine arrival, and Supply Checks with Hive/Fortification saves.
- **Ork Heuristic AI**: 3 difficulty presets (*Skirmish Boyz*, *Standard Warboss*, *Brutal Ghazghkull*) with animated step-by-step turn replay (`1× / 2× / Skip`).
- **Main Menu Rules & 5 One-Off Tutorials**: Full 1992 Rulebook & CRT reference from the Main Menu (and in-game Codex), plus 5 isolated tutorial scenarios.
- **Offline Martial Audio**: Toggleable SFX and **8 looping dramatic martial music soundtracks** synthesized via Web Audio API.

## Local Development
```bash
npm install
npm test
npm run dev
```
