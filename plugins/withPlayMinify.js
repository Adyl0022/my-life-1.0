// Google Play asked for more code shrinking and renaming (R8) in the Play edition (DEX obfuscation was 3%, Play wants 25%).
// It is switched on only when the Play edition is built (EXPO_PUBLIC_EDITION=play), so the GitHub APK stays as it is.
//
// History: the first minified build (December 2026) crashed on open. That build also had resource shrinking on.
// So the steps are now separate and each can be switched off from the workflow:
//   R8 code shrinking, optimisation and renaming: on for the Play edition. PLAY_MINIFY=0 turns it off.
//   Resource shrinking: off. PLAY_SHRINK_RES=1 turns it on, only after it has been tested on its own.
//   Renaming only: PLAY_OBFUSCATE=0 keeps names (for testing whether a crash comes from renaming).
// expo-build-properties in app.json also writes enableMinifyInReleaseBuilds=false. This plugin is listed before it,
// and config mods run in reverse order, so the value set here is the one that ends up in gradle.properties.
const { withGradleProperties, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARK = '# --- My Life 1.0 (Play edition)';

const RULES = `
${MARK}: keep what is called by name, from native code or by reflection ---
# Local Expo modules (modules/*): loaded by name from the generated module list.
-keep class expo.modules.localgemma.** { *; }
-keep class expo.modules.localllm.** { *; }
-keep class expo.modules.mltranslate.** { *; }
-keep class expo.modules.pdfrender.** { *; }
-keep class expo.modules.stepcounter.** { *; }
# On-device AI (LiteRT-LM, MediaPipe): native code reads these classes by name.
-keep class com.google.ai.edge.** { *; }
-keep class com.google.mediapipe.** { *; }
-keep class com.google.protobuf.** { *; }
# Health Connect: request and record classes are mapped by name.
-keep class dev.matinzd.healthconnect.** { *; }
-keep class androidx.health.connect.** { *; }
# ML Kit (translate, text recognition, document scanner).
-keep class com.google.mlkit.** { *; }
# whisper.rn (Hafazan Check): JNI entry points and the JSI holder it looks up by method name.
-keep class com.rnwhisper.** { *; }
# Microphone stream for Hafazan Check: events are sent from a native thread.
-keep class com.imxiqi.rnliveaudiostream.** { *; }
# Room databases (WorkManager's WorkDatabase): Room finds the generated *_Impl class from the database class name.
# With AGP 9 R8 this broke and the app crashed on open (emulator test, December 2026), so keep the names and constructors.
-keepnames class * extends androidx.room.RoomDatabase
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keepclasseswithmembernames class * { native <methods>; }
-keepattributes *Annotation*, Signature, InnerClasses, EnclosingMethod
# Readable crash reports in Play Console (with the uploaded mapping file).
-keepattributes SourceFile, LineNumberTable
-renamesourcefileattribute SourceFile
-dontwarn com.google.android.play.core.**
-dontwarn javax.annotation.**
-dontwarn org.slf4j.**
`;

module.exports = function withPlayMinify(config) {
  if (process.env.EXPO_PUBLIC_EDITION !== 'play' || process.env.PLAY_MINIFY === '0') return config;
  const shrinkRes = process.env.PLAY_SHRINK_RES === '1';
  const noObfuscate = process.env.PLAY_OBFUSCATE === '0';
  config = withGradleProperties(config, (cfg) => {
    const set = (k, v) => {
      const i = cfg.modResults.findIndex((x) => x.type === 'property' && x.key === k);
      if (i >= 0) cfg.modResults[i].value = v; else cfg.modResults.push({ type: 'property', key: k, value: v });
    };
    set('android.enableMinifyInReleaseBuilds', 'true');
    set('android.enableShrinkResourcesInReleaseBuilds', shrinkRes ? 'true' : 'false');
    return cfg;
  });
  config = withDangerousMod(config, ['android', async (cfg) => {
    const f = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
    const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    if (!old.includes(MARK)) fs.writeFileSync(f, old + RULES + (noObfuscate ? '-dontobfuscate\n' : ''));
    return cfg;
  }]);
  return config;
};
