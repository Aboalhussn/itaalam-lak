# اتعلم لك · Itaalam Lak

Daily 15-minute English app (A1 → C2) for me and my friends. Web (PWA) + Android APK from one codebase.

## Daily lesson
Smart review (SRS) → new words → listening → pronunciation → grammar → daily quiz (+ review of wrong answers). Weekly test.

## Also
- Placement test (A1 → C2)
- Stages path («المراحل», Duolingo-style): every level is units of word sets, grammar and stories, ending with a level test; 75% moves you up a level for real. Your own level's test is always open (test out)
- Content: 1385 words with IPA, Iraqi meaning and examples (A1 154 · A2 154 · B1 564 · B2 186 · C1 181 · C2 146), 236 sentences, 23 grammar lessons, 16 stories (two or more per level, 130 → 800 words), all validated with zod
- My word notebook (auto-added to review), import a word list file (Arabic optional)
- Writing practice with free grammar correction (LanguageTool)
- Streak, XP, levels, badges, friends leaderboard (group code, XP or days)
- Tap any word chip or English option to hear it; correct / wrong / finished sounds (original WAVs in `assets/sounds`, can be turned off)
- Voice choice: the phone's own English voices, best first; on Android a shortcut to install better free Google voices (offline)
- «لغة الشرح»: Iraqi always, Iraqi + English, English only (Arabic behind «اظهر الترجمة»), or auto (fades with your level)
- Daily reminder at any time, morning or evening
- Editable profile: name, age, photo (kept small, on the device and in your cloud backup)
- Light + dark (follows the phone)

## Everything free
| Feature | How |
|---|---|
| Audio | Device / browser text-to-speech (offline) |
| Pronunciation | On-device speech recognition |
| Exercises | Template generator from the curriculum + your words (offline) |
| Writing correction | LanguageTool public API (needs internet) |
| Reminders | Local notifications |
| Progress | Stored on the device |
| Leaderboard | Supabase free tier — name + weekly XP only |

## Theme
Navy `#0B0558` · Gold `#F5B83D` · Page `#F7F6FA` · Alexandria + IBM Plex Sans Arabic · Bdarbi mascot.

## Design
Claude Design canvas: https://claude.ai/artifact/Wx4Uh4Y6vowidSYasJH8Dm — source files in `docs/design/`.

## Streak flame and the app icon that follows your absence
- **Flame tiers** (`assets/brand/flame`): t0 = no streak, t1 = 1–6 days, t2 = 7–29, t3 = 30–99, t4 = 100–364, t5 = 365+.
  Based on the live streak (the free weekly freeze keeps it alive for one missed day). Crossing 7, 30, 100 or 365 shows a
  short celebration on the Done screen (with a haptic on Android). The flame is static when the system asks for reduced motion.
- **Android app icon** (`assets/brand/icon-states`), from whole days since the last finished lesson (Asia/Baghdad):
  sunrise 0–1 · sunset 2 · moon 3–6 · sleep 7+. Finishing a lesson brings it back to sunrise.
  - Switching a launcher icon makes Android restart the activity, so the app **only switches when it goes to the background**, never while you use it.
  - A WorkManager job (`expo-background-task`) also checks about **every 12 hours**. Android decides when it actually runs (battery saver,
    Doze and some vendors delay or skip it). If a run is skipped, the icon updates the next time the app goes to the background.
  - Some launchers take a few seconds to refresh the icon or briefly show a "shortcut removed" message.
  - Settings → «الأيكونة تتغير حسب غيابي» (on by default). Off = always sunrise.
- On the evening of the first day without a lesson (20:00), the reminder says «الشمس راح تغيب… خلّص درسك حتى تبقى طالعة».
- **Web**: the browser-tab favicon follows the same state at startup. Icons of an installed PWA come from the manifest and can't change.
