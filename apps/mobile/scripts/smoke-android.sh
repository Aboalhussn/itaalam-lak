#!/usr/bin/env bash
# Install the APK on the emulator, launch it from the launcher, and fail if it crashes.
set -u
PKG=com.itaalamlak.app
APK=${1:-itaalam-lak.apk}
adb wait-for-device
adb install -r "$APK"
adb logcat -c
# Launch exactly like the home-screen icon does (through the launcher activity alias).
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 30
adb logcat -d > logcat.txt
adb exec-out screencap -p > launch.png || true
PID=$(adb shell pidof "$PKG" | tr -d '\r')
echo "---- crash / React Native log ----"
grep -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS|ReactNative|Reanimated|Worklets|libc .*Fatal|DEBUG +: |ExpoModules|TaskManager|BackgroundTask|AlternateAppIcons" logcat.txt | head -200 || true
if [ -z "$PID" ] || grep -q "FATAL EXCEPTION" logcat.txt || grep -qE "Fatal signal|SIGABRT|SIGSEGV" logcat.txt; then
  echo "::error::The app crashed or exited after launch"
  exit 1
fi
echo "App is running (pid $PID)"
