#!/usr/bin/env bash
# Boot an iPhone and an iPad simulator, install the simulator build, launch
# it, open a deep link and record screenshots for the build matrix.
set -euo pipefail

app="$1"
out="$2"
bundle=org.kindrobots.slimecity
mkdir -p "$out"

# App Store submission needs the privacy manifest inside the bundle.
plutil -lint "$app/PrivacyInfo.xcprivacy"
plutil -extract NSPrivacyTracking raw "$app/PrivacyInfo.xcprivacy" | grep -qx false

pick() {
  xcrun simctl list devices available -j |
    python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; print(next(x['udid'] for r in sorted(d, reverse=True) if 'iOS' in r for x in d[r] if x['name'].startswith('$1')))"
}

for kind in iPhone iPad; do
  udid=$(pick "$kind")
  xcrun simctl boot "$udid" || true
  xcrun simctl bootstatus "$udid" -b
  xcrun simctl install "$udid" "$app"
  xcrun simctl launch "$udid" "$bundle"
  sleep 30
  xcrun simctl io "$udid" screenshot "$out/$kind-launch.png"
  xcrun simctl openurl "$udid" "slimecity://play/slime-city-pvp"
  sleep 10
  xcrun simctl io "$udid" screenshot "$out/$kind-deep-link.png"
  xcrun simctl spawn "$udid" launchctl list | grep "$bundle" > "$out/$kind-running.txt"
  xcrun simctl shutdown "$udid"
done
echo "iOS smoke passed: iPhone and iPad launch and deep link."
