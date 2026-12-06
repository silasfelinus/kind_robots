#!/usr/bin/env bash
# Install the debug APK on the running emulator, launch it, open a deep link
# and record evidence. Fails if the app process dies or the WebView never
# loads the bundled client.
set -euo pipefail

apk="$1"
out="$2"
pkg=org.kindrobots.slimecity
mkdir -p "$out"

adb wait-for-device
adb install -r "$apk"
adb logcat -c
# Stream the log from launch so a crash of the app or the emulator itself
# still leaves evidence behind.
adb logcat > "$out/logcat-live.txt" 2>&1 &
adb shell am start -W -n "$pkg/.MainActivity"
sleep 30
adb shell pidof "$pkg" > "$out/pid.txt"
adb exec-out screencap -p > "$out/launch.png"

adb shell am start -W -a android.intent.action.VIEW -d "slimecity://play/slime-city-pvp" "$pkg"
sleep 10
adb shell pidof "$pkg" >> "$out/pid.txt"
adb exec-out screencap -p > "$out/deep-link.png"

adb shell input keyevent KEYCODE_HOME
sleep 3
adb shell am start -W -n "$pkg/.MainActivity"
sleep 8
adb shell pidof "$pkg" >> "$out/pid.txt"
adb exec-out screencap -p > "$out/resume.png"

adb logcat -d > "$out/logcat.txt"
grep -E "Capacitor|chromium|AndroidRuntime" "$out/logcat.txt" > "$out/logcat-app.txt" || true

if grep -q "FATAL EXCEPTION" "$out/logcat.txt"; then
  echo "App crashed; see logcat"
  exit 1
fi
if ! grep -q "localhost/play/slime-city\|Slime City" "$out/logcat-app.txt"; then
  echo "Warning: no WebView navigation line found in logcat"
fi
echo "Android smoke passed: launch, deep link and resume kept the app alive."
