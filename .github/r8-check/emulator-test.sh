#!/bin/bash
# Opens the R8 test build on an Android emulator three times and fails if the app crashes or a native module is missing.
# Output goes to r8-out/: logcat, screenshots and a short result file.
set -u
PKG=com.adyl0022.mylife
OUT=r8-out
mkdir -p "$OUT"
adb wait-for-device
adb install -r MyLife-r8.apk || { echo "INSTALL FAILED" > "$OUT/result.txt"; exit 1; }
# Notifications on, so no system dialog covers the first screen.
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true

fail=0
for run in 1 2 3; do
  adb shell am force-stop $PKG
  adb logcat -c
  adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 45
  adb exec-out screencap -p > "$OUT/open-$run.png"
  adb logcat -d -v time > "$OUT/logcat-$run.txt"
  if adb shell pidof $PKG >/dev/null; then alive=yes; else alive=no; fi
  fatal=$(grep -c "FATAL EXCEPTION" "$OUT/logcat-$run.txt" || true)
  native=$(grep -cE "Fatal signal|DEBUG +: \*\*\*" "$OUT/logcat-$run.txt" || true)
  jsmissing=$(grep -ciE "Cannot find native module|TurboModuleRegistry.getEnforcing|NoSuchMethodError|ClassNotFoundException|NoClassDefFoundError" "$OUT/logcat-$run.txt" || true)
  echo "Run $run: app running=$alive, Java crashes=$fatal, native crashes=$native, missing class/module lines=$jsmissing" | tee -a "$OUT/result.txt"
  if [ "$alive" != yes ] || [ "$fatal" != 0 ] || [ "$native" != 0 ]; then fail=1; fi
done

grep -hE "FATAL EXCEPTION|AndroidRuntime|Cannot find native module|NoSuchMethodError|ClassNotFoundException|NoClassDefFoundError|ReactNativeJS.*(Error|Invariant)" "$OUT"/logcat-*.txt | head -200 > "$OUT/problems.txt" || true
# Print each crash with its stack trace into the workflow log.
for f in "$OUT"/logcat-*.txt; do
  echo "===== $f"
  grep -A 45 "FATAL EXCEPTION" "$f" | head -150
  grep -E "Cannot find native module|NoSuchMethodError|ClassNotFoundException|NoClassDefFoundError" "$f" | head -10
done
if [ $fail = 0 ]; then echo "RESULT: opened 3 times without a crash" | tee -a "$OUT/result.txt"; else echo "RESULT: CRASH (see problems.txt and logcat)" | tee -a "$OUT/result.txt"; fi
exit $fail
