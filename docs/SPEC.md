# Itaalam Lak (اتعلم لك) — Product Spec

A daily 15-minute morning English app for an Iraqi Arabic speaker and his friends, taking learners from A1/A2 to B1.
Two clients from one monorepo: **web (React + Vite, installable PWA)** and **mobile (React Native / Expo, Android APK)**.
Everything must be **free**: no paid APIs, no paid AI, no paid hosting.

Design source of truth: `docs/design/*.dc.html` (27 screens, open them as HTML to read layout, copy and states) and the live canvas
https://claude.ai/artifact/Wx4Uh4Y6vowidSYasJH8Dm . Theme tokens: `docs/theme.json`. Mascot: `assets/mascot.png`, `assets/mascot-flip.png`.

---

## 1. Users and accounts
- No sign-up, no passwords. First run: placement test → name → morning reminder time → optional friends group code.
- A device id (UUID) is generated locally. All progress lives **on the device**.
- Only the leaderboard is shared: `{group_code, device_id, name, week, xp}`.

## 2. Content (ships inside the app, works offline)
Authored as typed JSON in `packages/content`. Every item has an id, level (`A1` | `A2` | `B1`) and topic
(`daily` | `work` | `tech` | `conversation`).

| Content | Target amount |
|---|---|
| Words | ~1,500 (A1 400, A2 500, B1 600): `en`, `ipa`, `pos`, `ar` (Iraqi-friendly meaning), `exampleEn`, `exampleAr`, optional `note` (common mistake) |
| Sentences | ~600 for listening / ordering / speaking, each with `ar` translation and linked word ids |
| Grammar lessons | ~36 (A1 12, A2 12, B1 12): title, explanation in Iraqi Arabic, a pattern table, 2–3 examples, 3–6 exercises |
| Stories | **24** (A1 8, A2 8, B1 8), increasing difficulty and length from ~150 to ~700 words; each has paragraphs, a glossary of key words, audio via TTS, 4 comprehension MCQs |
| Placement test | Pool of 45 items (15 per level), adaptive, 15 questions shown |
| Weekly test | Generated from the week's learned words + grammar (20 Qs: 8 vocab, 5 grammar, 4 listening, 3 reading) |

Explanation language: Iraqi Arabic at A1, gradually more English at A2, mostly English with Arabic on tap at B1
(`explainMode`: `ar` | `mixed` | `en`, derived from level, overridable in Settings).

## 3. Daily lesson (≈15 min, length setting 10 / 15 / 20)
Built each morning by `packages/core` `buildDailyLesson(state, date)`:
1. **Smart review**: due cards from SRS (words from lessons, notebook and wrong quiz answers). Rating: نسيتها / صعبة / زينة / سهلة.
2. **New words**: 5–8 from the curriculum at the learner's level, topics rotated (daily, work, tech, conversation).
3. **Listening**: hear a sentence (normal + 0.7× speed) → order word chips, or type it.
4. **Pronunciation**: read a sentence aloud; speech recognition compares words; score %, words coloured ok / warn.
5. **Grammar**: today's mini lesson + 1–3 exercises.
6. **Daily quiz**: 5 MCQs (meaning, fill-the-gap, listening). Then **review wrong answers** with explanations; wrong items go into SRS.
7. **Done** screen: XP, new words, accuracy, time, streak.

Exercise generation is **template-based** in `packages/core` (no AI): cloze from example sentences, meaning MCQ with distractors of same
level/pos/topic, ordering from sentences, listening dictation, "make a sentence with X" writing prompts.

Progress inside a lesson is saved after every step, so the learner can leave and resume.

## 4. Other features
- **Stories library**: filters (all / A1 / A2 / B1 / finished), progress "read X of 24", next story unlocks after the previous one at the same level;
  reader with TTS play, speed (0.75× / 1×), font size, tap any word → bottom sheet with meaning + speak + "add to notebook"; then comprehension quiz.
- **My notebook (دفتري)**: search, filters (all / from stories / added by me / hard), strength dots (SRS stage), "due today" banner, add-word sheet
  (word, meaning, optional example, topic). Added words enter SRS the next day.
- **Writing practice**: prompt "write a sentence about your day using X"; correction via LanguageTool; shows errors with Arabic explanations of
  common rules where possible; needs internet, otherwise the Offline screen and the lesson continues without it.
- **Weekly test** (unlocks on the 7th day of a streak week) with +50 XP.
- **Gamification**: streak (with one free "freeze" per week), XP, levels (every 100 XP), CEFR progress to next level, badges
  (7-day streak, 30-day streak, 100/500 words, 5/24 stories, pronunciation ≥ 90% x10, top of group).
- **Leaderboard**: weekly (resets Saturday 00:00 Asia/Baghdad) and all-time, podium + list, own row highlighted, share group code.
- **Profile**: name, level bar, stats (streak, known words, stories read, quiz accuracy), weekly XP bars, badges.
- **Settings**: lesson length, reminder on/off + time, explanation language, voice accent (US / UK), theme (system / light / dark),
  export / import backup (JSON file), leave group, erase progress (typed confirmation «امسح»).
- **States**: empty notebook, offline (writing + leaderboard), loading skeletons, errors with retry.

## 5. Free services map
| Need | Web | Mobile |
|---|---|---|
| Text-to-speech | `speechSynthesis` (en-US / en-GB voices) | `expo-speech` (device TTS, offline) |
| Speech recognition | `webkitSpeechRecognition` (needs internet in Chrome) | `expo-speech-recognition` with `requiresOnDeviceRecognition` when available; prompt to download the English offline pack |
| Storage | IndexedDB (Dexie) | `expo-sqlite` (or MMKV) behind the same `Storage` interface |
| Reminders | Notification API + service worker (best effort) | `expo-notifications` local daily trigger |
| Grammar check | LanguageTool public API `https://api.languagetool.org/v2/check` (≤ 20 req/min, debounce) | same |
| Leaderboard | Supabase free tier (anon key, RLS) | same |
| Hosting | GitHub Pages | APK via GitHub Actions release |

Supabase table `scores(group_code text, device_id uuid, name text, week text, xp int, updated_at timestamptz, primary key(group_code, device_id, week))`,
RLS: anyone may select by group_code; insert/update only their own device_id row (send device_id as a header claim or use an RPC `upsert_score`).
If no Supabase keys are configured the leaderboard shows a friendly "not connected" state; everything else works.
Unsynced XP is queued and pushed when online.

## 6. Architecture (monorepo, pnpm workspaces)
```
apps/
  web/        React 18 + Vite + TypeScript + react-router + vite-plugin-pwa
  mobile/     Expo (SDK latest) + React Native + TypeScript + expo-router
packages/
  core/       pure TS, no React: models, SRS, lesson builder, exercise generators, scoring, XP/streak/badges, week math, Storage interface
  content/    typed JSON content + validators (zod) + build-time checks (unique ids, levels, story lengths)
  theme/      tokens from docs/theme.json → TS objects (light/dark), font names
  i18n/       Iraqi Arabic UI strings (+ English for later)
```
- Both apps import `core`, `content`, `theme`, `i18n`. UI is written twice (DOM vs RN) but logic and data are shared.
- SRS: SM-2 style with 4 grades; intervals: again 1 min, hard 10 min / ×1.2, good ×2.5, easy ×3.5 (first good = 1 day, first easy = 4 days).
- All dates in `Asia/Baghdad`.

## 7. UI rules (both apps)
- RTL layout, Arabic copy in Iraqi dialect exactly as in the designs. English content is LTR-isolated.
- Tokens only (`docs/theme.json`), light + dark follow system by default.
- Floating tab bar: اليوم، القصص، دفتري، المنافسة، حسابي. Lesson screens hide the tab bar and show a top progress bar + close.
- One main action per screen, full-width 56px pill button at the bottom.
- Touch targets ≥ 44, `accessibilityLabel` / `aria-label` on icon buttons, contrast AA in both modes.
- Mascot (`assets/mascot*.png`) on welcome, placement result, lesson done and empty states; it looks toward the text.
- Portrait only on mobile.

## 8. Screens (match `docs/design/`)
Onboarding: Main (welcome), Placement, PlacementResult, Join.
Daily: Home, Review, NewWord, Listening, Speak, Grammar, Quiz, QuizReview, Done.
Library: Stories, StoryReader, StoryQuiz, Notebook, AddWord, Writing.
Progress: Leaderboard, Profile, WeeklyTest, Settings.
Dark + states: HomeDark, StoryReaderDark, EmptyNotebook, Offline.

## 9. Delivery
- GitHub Actions:
  - `ci.yml`: install, typecheck, lint, unit tests (core), content validation, web build.
  - `web.yml`: deploy `apps/web` to GitHub Pages on push to `main` (base path `/itaalam-lak/`).
  - `android.yml`: `expo prebuild` + Gradle `assembleRelease` (debug-signed or keystore from secrets) → GitHub Release `v1.0.N` with
    `itaalam-lak.apk`; stable link `releases/latest/download/itaalam-lak.apk`.
- README: how to run, links, what needs internet.

## 10. Phases
1. Monorepo, theme, core (models, SRS, lesson builder, generators) with unit tests, content seed (A1 + A2 first: ~300 words, 8 grammar, 8 stories,
   placement pool), web app: onboarding + full daily lesson + Home + Done, CI + Pages.
2. Mobile app (Expo) with the same onboarding + daily lesson, local notifications, TTS + on-device speech, Android APK workflow.
3. Stories + reader + notebook + writing (LanguageTool) on both apps.
4. Gamification, profile, leaderboard (Supabase), weekly test, settings, backup, dark mode polish, all states.
5. Full content to B1 (all counts in section 2), content QA, accessibility + RTL pass, screenshots per screen in light/dark.
