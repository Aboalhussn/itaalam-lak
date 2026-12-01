# Brand — Itaalam Lak (اتعلم لك)

Logo direction "أ · فقاعة الصباح": a white speech bubble (speaking English) with a gold rising sun (the morning lesson) on navy.
Colours: navy `#0B0558`, gold `#F5B83D`, white. Wordmark: Alexandria ExtraBold, gold underline under «لك». Tagline: IBM Plex Sans Arabic Medium.
All SVGs are pure shapes (text converted to outlines) so they need no font.

| File | Use |
|---|---|
| `icon.svg`, `icon-1024.png` | Main app icon, full-bleed square (Expo `icon`, iOS) |
| `playstore-512.png` | Google Play listing icon |
| `adaptive-foreground.svg`, `adaptive-foreground-1024.png` | Android adaptive icon foreground (transparent, inside the 66% safe zone); background colour `#0B0558` |
| `adaptive-monochrome.svg`, `adaptive-monochrome-1024.png` | Android 13+ themed icon |
| `notification-icon.svg`, `notification-icon-96.png` | Android status-bar notification icon (white silhouette) |
| `splash-icon.svg`, `splash-icon-1024.png` | Splash screen image; splash background `#0B0558` |
| `icon-rounded.svg`, `pwa-192.png`, `pwa-512.png` | Web app manifest icons (purpose `any`) |
| `maskable.svg`, `pwa-maskable-512.png` | Web manifest icon (purpose `maskable`) |
| `apple-touch-icon-180.png` | iOS home screen for the web app |
| `favicon.svg`, `favicon-32.png`, `favicon.ico` | Browser tab |
| `mark.svg`, `mark-512.png` | Bubble+sun mark alone, transparent (in-app headers, empty states) |
| `logo-horizontal-light.svg/.png` | Full logo on white (icon right, wordmark + tagline left, RTL) |
| `logo-horizontal-dark.svg/.png` | Full logo on navy |
| `wordmark-navy.svg`, `wordmark-white.svg` | «اتعلم لك» wordmark alone, transparent |

Rules: don't recolour, stretch, rotate or add effects; keep clear space of at least the bubble's tail height around the logo;
minimum icon size 24px (use `favicon-32.png` below 48px).

## Streak flame (`flame/`)
Six tiers, picked from the live streak length. SVG layers have ids (`flame`, `outer`, `mid`, `core`, `sparks`, `glow`, `crown`) for animation.

| File | Streak |
|---|---|
| `flame-t0` | 0 (no streak / lost): grey outline |
| `flame-t1` | 1–6 days: small flame |
| `flame-t2` | 7–29: two layers + core |
| `flame-t3` | 30–99: bigger + sparks |
| `flame-t4` | 100–364: largest + sparks + glow |
| `flame-t5` | 365+: legendary violet flame + crown |

## App icon by absence (`icon-states/`)
Chosen from whole days since the last completed lesson (Asia/Baghdad). Back to `sunrise` as soon as a lesson is finished.

| State | Days away | Files |
|---|---|---|
| `sunrise` | 0–1 | `icon-sunrise`, `adaptive-foreground-sunrise` (bg `#0B0558`) |
| `sunset` | 2 | `icon-sunset`, `adaptive-foreground-sunset` (bg `#2B1A5E`) |
| `moon` | 3–6 | `icon-moon`, `adaptive-foreground-moon` (bg `#08043D`) |
| `sleep` | 7+ | `icon-sleep`, `adaptive-foreground-sleep` (bg `#05032A`) |
`icon-rounded-*` are for the web favicon / in-app previews.
