#!/usr/bin/env bash
# Download the Gradle that the generated Android project asks for and accept it ONLY if its SHA-256 matches the official checksum.
# Usage: bash scripts/fetch-gradle.sh android/gradle/wrapper/gradle-wrapper.properties "$RUNNER_TEMP"
# Result: gradle-wrapper.properties gets distributionSha256Sum=<official checksum> (Gradle itself checks it again),
#         and distributionUrl points to the verified local copy when a mirror delivered a matching file.
# It never accepts a file only because "unzip -t" says it is a valid zip.
set -u
PROPS=${1:?path to gradle-wrapper.properties}; DEST=${2:?download folder}
F=$(sed -n 's/^distributionUrl=//p' "$PROPS" | sed 's#\\##g' | xargs basename)
V=$(echo "$F" | sed -E 's/^gradle-(.*)-(bin|all)\.zip$/\1/')
case "$F" in gradle-*-bin.zip|gradle-*-all.zip) ;; *) echo "::error::Unexpected Gradle file name: $F"; exit 1;; esac

# 1. Official checksums written down in this repo (from gradle.org/release-checksums and services.gradle.org/versions/all).
case "$F" in
  gradle-9.4.1-bin.zip) EXP=2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb ;;
  *) EXP="" ;;
esac
# 2. A version not in the list above: ask Gradle's own servers for the checksum over HTTPS (the file may then come from a mirror).
if [ -z "$EXP" ]; then
  echo "Gradle $V is not in the pinned list; reading its checksum from Gradle's official server."
  for s in "https://services.gradle.org/distributions/$F.sha256" "https://downloads.gradle.org/distributions/$F.sha256"; do
    EXP=$(curl -fsSL --retry 2 --connect-timeout 20 --max-time 60 "${GRADLE_SHA_URL:-$s}" 2>/dev/null | tr -d '[:space:]' | cut -c1-64)
    echo "$EXP" | grep -Eq '^[0-9a-f]{64}$' && break; EXP=""
  done
fi
if ! echo "$EXP" | grep -Eq '^[0-9a-f]{64}$'; then echo "::error::Could not get an official SHA-256 for $F, so this build stops."; exit 1; fi
echo "Official SHA-256 for $F: $EXP"

# Gradle itself refuses any distribution that does not match this value (also when it downloads it by itself).
grep -q '^distributionSha256Sum=' "$PROPS" && sed -i '/^distributionSha256Sum=/d' "$PROPS"
echo "distributionSha256Sum=$EXP" >> "$PROPS"

# The build may start only if Gradle is certain to check the checksum: the properties must hold the official value, and when they point at a local
# file, that file must hash to exactly that value.
finish_check(){
  grep -Eq "^distributionSha256Sum=$EXP\$" "$PROPS" || { echo "::error::distributionSha256Sum is missing in $PROPS, so this build stops."; exit 1; }
  case "$(sed -n 's/^distributionUrl=//p' "$PROPS")" in
    file*) lf=$(sed -n 's/^distributionUrl=//p' "$PROPS" | sed 's#\\##g; s#^file:##'); [ "$(sha256sum "$lf" | cut -d' ' -f1)" = "$EXP" ] || { echo "::error::The local Gradle file does not match the checksum, so this build stops."; exit 1; } ;;
  esac
}

URLS=${GRADLE_URLS:-"https://services.gradle.org/distributions/$F https://downloads.gradle.org/distributions/$F https://github.com/gradle/gradle-distributions/releases/download/v$V/$F https://mirrors.cloud.tencent.com/gradle/$F https://repo.huaweicloud.com/gradle/$F"}
for u in $URLS; do
  echo "Trying $u"
  rm -f "$DEST/$F"
  if curl -fL --retry 2 --retry-delay 5 --connect-timeout 20 --max-time 400 -o "$DEST/$F" "$u"; then
    GOT=$(sha256sum "$DEST/$F" | cut -d' ' -f1)
    if [ "$GOT" = "$EXP" ]; then
      echo "Checksum OK. Got Gradle from $u"
      sed -i "s#^distributionUrl=.*#distributionUrl=file\\\\:$DEST/$F#" "$PROPS"
      grep -E '^distribution(Url|Sha256Sum)=' "$PROPS"
      finish_check; exit 0
    fi
    echo "::warning::Checksum did not match from $u (got $GOT). File thrown away."
  fi
  rm -f "$DEST/$F"
done
echo "::warning::No download source gave a file with the official checksum. Gradle's own wrapper will try the official server and will refuse a file that does not match."
finish_check; exit 0
