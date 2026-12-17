#!/usr/bin/env bash
# Run after "expo prebuild --platform ios", before "pod install". Only changes the generated ios/ folder, never the app code.
# A free Apple ID cannot use Push Notifications, so the push entitlement is removed. Reminders on the phone itself (local notifications) still work.
set -euo pipefail
cd "$(dirname "$0")/../ios"
PB=/usr/libexec/PlistBuddy
for f in */*.entitlements; do
  [ -f "$f" ] || continue
  echo "Entitlements: $f"
  "$PB" -c "Print" "$f" || true
  "$PB" -c "Delete :aps-environment" "$f" 2>/dev/null && echo "  removed aps-environment" || echo "  no aps-environment"
done
for f in */Info.plist; do
  [ -f "$f" ] || continue
  if "$PB" -c "Print :UIBackgroundModes" "$f" 2>/dev/null | grep -q remote-notification; then
    # remove only the remote-notification entry, keep other background modes (for example audio)
    n=$("$PB" -c "Print :UIBackgroundModes" "$f" | grep -c "^    ")
    for ((i = n - 1; i >= 0; i--)); do
      v=$("$PB" -c "Print :UIBackgroundModes:$i" "$f")
      [ "$v" = "remote-notification" ] && "$PB" -c "Delete :UIBackgroundModes:$i" "$f" && echo "  removed remote-notification from $f"
    done
  fi
done
echo "Prepared."
