# اتعلم لك · Itaalam Lak

Daily 15-minute morning English app (A1 → B1) for me and my friends. Web (PWA) + Android APK from one codebase.

## Daily lesson
Smart review (SRS) → new words → listening → pronunciation → grammar → daily quiz (+ review of wrong answers). Weekly test.

## Also
- Placement test (A1 / A2 / B1)
- My word notebook (auto-added to review)
- 24 graded stories (A1 → B1, getting longer) with tap-to-translate and comprehension questions
- Writing practice with free grammar correction (LanguageTool)
- Streak, XP, levels, badges, friends leaderboard (group code)
- Light + dark (follows the phone), Iraqi Arabic explanations that fade out as the level rises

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
