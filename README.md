# Complaining & The Brain — Stylized 3D / 2.5D Bilingual Reel

A GitHub-ready 1080×1920 (9:16), 30fps **Three.js + 2.5D Editorial HUD** video pipeline that renders both **English (`output_en.mp4`)** and **Spanish (`output_es.mp4`)** in parallel on GitHub Actions.

## Quick Start (GitHub Actions)
1. Push this repository to GitHub.
2. *(Optional)* Drop your own narration files at `audio/voiceover_en.mp3` and/or `audio/voiceover_es.mp3`. If omitted, the workflow automatically synthesizes them with `edge-tts` (`en-US-BrianNeural` (EN) and `es-ES-AlvaroNeural` (ES), tuned for a calm, authoritative advice delivery).
3. Open **Actions → Render 3D/2.5D Bilingual Reel (EN + ES) → Run workflow**.
4. Download `complaining-brain-reel-en` (`output_en.mp4`) and `complaining-brain-reel-es` (`output_es.mp4`) from the workflow artifacts.

## Local Development
```bash
pip install -r requirements.txt
npm install
npx playwright install chromium

python scripts/generate_voiceover.py --lang en
python scripts/extract_captions.py --lang en
python scripts/generate_sfx.py --lang en
npm run preview:en
npm run render:en
```

## Architecture
- `config/shots.json` — Single source of truth for all 10 3D dioramas, camera trajectories, vibration cues, SFX triggers, and EN/ES HUD text.
- `config/scripts.json` — Clean, tag-free English & Spanish narration scripts.
- `src/dioramas.js` — 10 bespoke stylized 3D sculptures (anatomical brain + cortisol surge, replay loop, beating heart + vials, macro dendritic synapse wear, shifting attention rings, threat monolith corridor, calming amygdala, loop vs. stepped plan bridge, twin recovery brains, and reframe prism).
- `src/hud.js` & `src/captions.js` — 2.5D editorial vignette, live Lead-II ECG strip, lower-third data cards, and `faster-whisper` active-word gold-pill captions.
- `render.js` — Deterministic `window.setTime(t)` Playwright SwiftShader renderer piping JPEG quality-96 frames into FFmpeg (`libx264 -crf 16`) with `adelay + amix + alimiter` audio mastering.
