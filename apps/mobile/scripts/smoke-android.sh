#!/usr/bin/env bash
# Install the APK on the emulator, launch it from the launcher, walk to Home and Profile,
# and fail if the app crashes at any point.
set -u
PKG=com.itaalamlak.app
APK=${1:-itaalam-lak.apk}

crashed() {
  adb logcat -d > logcat.txt
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r')
  [ -z "$pid" ] || grep -q "FATAL EXCEPTION" logcat.txt || grep -qE "Fatal signal|SIGABRT|SIGSEGV" logcat.txt
}
report() {
  echo "---- crash / React Native log ----"
  grep -E "FATAL EXCEPTION|AndroidRuntime: |Caused by|ReactNativeJS|Fatal signal|libc .*Fatal" logcat.txt | grep -v "RuntimeInit\|boot image\|lock profiling\|Monkey\|VM exiting\|Shutting down VM" | head -120 || true
}
# Tap the centre of the first on-screen element whose text or description contains $1.
tap_text() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb pull /sdcard/ui.xml ui.xml >/dev/null 2>&1
  local b
  b=$(python3 - "$1" <<'PY'
import re, sys
t = sys.argv[1]
x = open('ui.xml', encoding='utf8').read()
for m in re.finditer(r'<node [^>]*>', x):
    n = m.group(0)
    if t in n:
        b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
        if b:
            x1, y1, x2, y2 = map(int, b.groups())
            print((x1 + x2) // 2, (y1 + y2) // 2)
            break
PY
)
  if [ -z "$b" ]; then echo "  (not found: $1)"; return 1; fi
  echo "  tap «$1» at $b"
  adb shell input tap $b
}
step() {
  sleep "${2:-6}"
  adb exec-out screencap -p > "$1.png" || true
  if crashed; then report; echo "::error::The app crashed at step: $1"; exit 1; fi
  echo "ok: $1"
}

adb wait-for-device
adb install -r "$APK"
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
step launch 25
tap_text "عندي كود مجموعة" && step join 6
tap_text "android.widget.EditText" && adb shell input text "Ali" && adb shell input keyevent 111
tap_text "ثبّت وابدي" && step home 10
# Android asks for notification permission after Join; answer it like a user would.
tap_text 'text="Allow"' && sleep 3
# Must really be on the stages path now (unit banner with the unit's word list).
tap_text "كلمات الوحدة" >/dev/null || { echo "::error::Stages path did not appear after Join"; exit 1; }
step path-guide 4
adb shell input keyevent 4   # close the word list sheet
tap_text 'content-desc="اليوم"' && step home 6
tap_text "درس اليوم" >/dev/null || { echo "::error::Today screen did not open"; exit 1; }
tap_text "حسابي" && step profile 6
tap_text "المنافسة" && step leaderboard 6
tap_text 'content-desc="المراحل"' && step path-again 4
adb shell input keyevent 3   # leave the app (background): icon sync must not crash it
sleep 5
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
step relaunch 8
report
echo "App survived launch, onboarding, stages path, Today, Profile, leaderboard and background/foreground."
