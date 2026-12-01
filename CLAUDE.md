# CLAUDE.md — Itaalam Lak

Read `docs/SPEC.md` first; it is the product spec. Designs: `docs/design/*.dc.html` (one file per screen). Tokens: `docs/theme.json`.

## Stack (do not change without asking)
- pnpm workspaces monorepo, TypeScript strict everywhere.
- `apps/web`: React 18 + Vite + react-router + vite-plugin-pwa + Dexie.
- `apps/mobile`: Expo + React Native + expo-router + expo-speech + expo-speech-recognition + expo-notifications + expo-sqlite.
- `packages/core` (pure TS, no React), `packages/content`, `packages/theme`, `packages/i18n`.
- Tests: Vitest for packages; Playwright for web smoke flows.

## Rules
- Everything free: no paid APIs, no AI APIs, no paid hosting. If a step needs a key (Supabase URL / anon key), stop and ask me; the app must still run without it.
- Business logic lives in `packages/core` and is shared; apps only render and call core.
- Use theme tokens only, never raw hex in components. Dark mode = the dark token set, never invert.
- RTL Arabic UI in Iraqi dialect, copied from the designs; English learning content is LTR-isolated.
- Match the designs' layout, spacing, radii, copy and states. When a design is missing a state (loading/error/empty), follow the same style.
- Offline first: everything except writing correction and leaderboard sync works with no internet.
- Content is real and correct English (CEFR-appropriate). No lorem ipsum, no placeholder words. Validate content with zod in CI.
- Work phase by phase (SPEC section 10). At the end of each phase: typecheck, tests, build, commit with a clear message, push, and give me
  a short report (what changed, links, what's still missing).
- Never commit secrets. Use `.env.example`.
