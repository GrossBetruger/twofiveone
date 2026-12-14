# TwoFiveOne

A lean music theory trainer web app — starting with Major and Minor **ii–V–I** progressions across all 12 keys.

## Features
- **Major & Minor 2-5-1s** across all 12 keys (Chords or Root Notes, Full 2-5-1 or Single degree)
- **3 Input Modes**: Type (flexible jazz/pop notation + enharmonics), Interactive 2-Octave Piano, and Multiple Choice
- **Built-in Web Audio Synth**: Warm electric-piano playback for notes, chords, and voice-led progressions
- **Timed Sprints**: 60s / 120s speed drills with combo multipliers and personal bests
- **Key Mastery & Reference**: Local progress tracking, weak-key drilling, and an interactive 12-key reference sheet

## Development
```bash
npm install
npm run dev
```

## Test & Build
```bash
npm test
npm run build
```

## Server Deployment
### Option 1: Docker / Docker Compose
```bash
docker compose up -d --build
```
The app will be served on port `8080` (configurable in `docker-compose.yml`).

### Option 2: Static Hosting
Run `npm run build` and serve the `dist/` directory with Nginx, Caddy, Vercel, Cloudflare Pages, or any static host.
