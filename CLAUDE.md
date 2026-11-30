# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Edu CoreX — an interactive learning app for children with hearing and speech impairments (Kazakh-first, with Russian). Game-style listening, articulation, reading and voice exercises for a preparatory group and grades 1–4. One web codebase ships as a website (Vercel / Docker), an Android/iOS app (Capacitor, with Capgo OTA updates) and a Windows desktop app (Electron).

The UI text and most docs are in Kazakh/Russian. Keep both locales (`kk`, `ru`) working when you change user-facing text.

## Commands

```sh
npm run dev            # Vite dev server on http://localhost:8080
npm run build          # production build into dist/
npm run lint           # ESLint
npx tsc -b --noEmit    # type check (CI runs this; the build does not type-check)
npm test               # Vitest unit tests (jsdom), src/**/*.{test,spec}.{ts,tsx}
npm run test:watch
npx vitest run src/features/practice/audio/ttsClient.test.ts   # single unit test file
npm run test:ui        # Playwright e2e (starts its own Vite server, uses installed Chrome)
npm run test:ui -- e2e/practice-frog.spec.ts                  # single e2e spec
npm run test:ui -- e2e/practice-frog.spec.ts -g "test name"   # single e2e test
```

CI (`.github/workflows/verify-ui.yml`) runs: build → lint → `tsc -b --noEmit` → `npm test` → `npm run test:ui`.

Running e2e against the production build (PowerShell). Playwright then starts `server/production-server.mjs` instead of Vite:

```powershell
npm run build
$env:UI_TEST_PRODUCTION = '1'; $env:UI_TEST_PORT = '8387'
npm run test:ui -- e2e/practice-react.spec.ts e2e/ui.spec.ts
Remove-Item Env:UI_TEST_PRODUCTION; Remove-Item Env:UI_TEST_PORT
```

`docs/REACT_MIGRATION.md` (section "Проверки") lists which e2e specs cover which exercise. Use it to choose the specs to run after a change.

Platform builds: `npm run android:sync`, `npm run ios:sync`, `npm run electron:dev`, `npm run dist:win`.

## Architecture

### Two Vite entry points (`vite.config.ts` → `build.rollupOptions.input`)

1. **Landing site**: `index.html` → `src/main.tsx` → `src/App.tsx`. React Router pages (`src/pages/`), shadcn/ui components (`src/components/ui`), Supabase auth (`src/contexts/AuthContext.tsx`, `src/lib/supabase.ts`). The `/original/...` routes redirect to the practice app.
2. **Practice app**: `original/index2.html` (served at `/original/index2.html`) → `src/features/practice/main.tsx`. All exercises live here. The URL is kept from the old HTML/JS version and must not change, because native apps and links depend on it.

### Practice app (`src/features/practice/`)

The practice app was moved from classic scripts to React (see `docs/REACT_MIGRATION.md`). Its structure follows from that history:

- **Single React root, screens as portals.** `PracticeShell.tsx` renders the `.screen` containers and shared `<audio>` elements. `PracticeApp.tsx` portals each feature component into its container. Existing element IDs and CSS classes are visual and test contracts, so keep them.
- **Navigation** (`navigation/screenNavigator.ts`) owns `window.showScreen`. Assigning to it again throws. Modules register lifecycle hooks (`leave` → `prepare` → switch → `enter`) instead of wrapping it. React reads the active screen through `useActiveScreen()` / `useSyncExternalStore`. Unknown screen IDs throw before any side effects.
- **`runtime/`** contains adapters that install public/global APIs (`showScreen`, audio stop, rewards, etc.) for each feature. It is not a second UI. Do not add DOM renderers, `innerHTML` UI or inline handlers. All markup belongs to React.
- **Feature folders** (`train/`, `frog/`, `vowels/`, `curriculum/`, `learning/`, `choiceExercises/`, …) each hold their own TypeScript state/session module plus React components. Shared listening session logic is in `learning/session.ts`. Curriculum session logic is in `curriculum/session.ts`. The 21 simpler exercises share `choiceExercises/` (content/store/playback/`ChoicePractice.tsx`).
- **Audio** (`audio/`): `runtime.ts` owns global stop, TTS, preload and SFX. `mediaCoordinator.ts` keeps one active learning recording, so a new one stops the previous one. `ttsClient.ts` checks the local kk/ru voice maps first, then `/api/tts`. `preloader.ts` downloads from the same origin only and has a size/count budget.
- **Cleanup invariant:** on exit, every exercise must release timers, subscriptions, playback, microphone streams and blob URLs. A late async result must never change the next screen. Tests check this.
- **Pedagogical invariants** checked by tests: answers unlock only after the audio has fully played; a wrong answer allows a retry; a correct answer gives exactly one reward.
- **Data:** learning content and audio maps are in `features/practice/data/` and bundled by Vite (split into the `curriculum-content` / `practice-audio-data` chunks). Static images, audio, ONNX/WASM phoneme models, CSS and workers stay in `public/original/` at their legacy URLs.
- **Locale:** `locale/` holds the dictionary and language state. Components render their own translations. There is no global DOM translator.

### Speech / phoneme model

Microphone exercises (train, voice presence, etc.) run a local phoneme model in a worker (`public/original/js/phoneme-worker.js`, models under `public/original/models/`). The dev server serves these `.wasm`/`.onnx` files through a custom middleware. `e2e/fixtures.ts` replaces the worker with a stub, so passing UI tests do **not** prove real model inference. Import `test`/`expect` from `./fixtures` in e2e specs.

### Server-side APIs

`api/ai-chat.js`, `api/ai-evaluate.js` and `api/tts.js` are Vercel-style handlers. `server/production-server.mjs` serves `dist/` and mounts the same handlers (used by Docker and production-mode e2e). In `npm run dev`, a Vite plugin provides a local `/api/tts` that proxies only Yandex TTS (needs `YANDEX_API_KEY` or `YANDEX_IAM_TOKEN` in `.env`). Secrets must stay server-only: never prefix them with `VITE_`. See `.env.example`.

Supabase schema and migrations are in `supabase/`. `deploy/` holds separate auxiliary services (Kazakh MMS TTS, Yandex SpeechKit bridge, VPS compose).

### Content tooling

`tools/*.mjs` generate and verify curriculum content and audio, e.g. `tools/build-curriculum-content.mjs` and `tools/verify-production-learning-assets.mjs` (run after `npm run build`). Curriculum generation reads drafts from `docs/trello-verification/` and will not run unless `content-approval.json` has `approvedBy: "user"`. Do not set that approval yourself.

## Conventions

- Path alias `@/` → `src/`. TypeScript runs in non-strict mode (`strict: false`, `strictNullChecks: false`).
- `public/original` is excluded from ESLint.
- `dist/`, `test-results*/` and `release/` are build outputs.
