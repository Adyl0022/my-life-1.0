// Google Play asked for more code shrinking and renaming (R8) in the Play edition.
// It is switched on only when the Play edition is built (EXPO_PUBLIC_EDITION=play), so the GitHub APK stays as it is.
const { withGradleProperties, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const RULES = `
# --- My Life 1.0 (Play edition): keep what is called by name, from native code or by reflection ---
-keep class expo.modules.localgemma.** { *; }
-keep class expo.modules.localllm.** { *; }
-keep class expo.modules.mltranslate.** { *; }
-keep class expo.modules.pdfrender.** { *; }
-keep class expo.modules.stepcounter.** { *; }
-keep class com.google.ai.edge.** { *; }
-keep class com.google.mediapipe.** { *; }
-keep class com.google.protobuf.** { *; }
-keep class dev.matinzd.healthconnect.** { *; }
-keep class androidx.health.connect.** { *; }
-keep class com.google.mlkit.** { *; }
-keepclasseswithmembernames class * { native <methods>; }
-keepattributes *Annotation*, Signature, InnerClasses, EnclosingMethod
-dontwarn com.google.android.play.core.**
-dontwarn javax.annotation.**
-dontwarn org.slf4j.**
`;

module.exports = function withPlayMinify(config) {
  // Off unless asked for: the first minified Play build crashed on open. Set PLAY_MINIFY=1 to try it again.
  if (process.env.EXPO_PUBLIC_EDITION !== 'play' || process.env.PLAY_MINIFY !== '1') return config;
  config = withGradleProperties(config, (cfg) => {
    const set = (k, v) => {
      const i = cfg.modResults.findIndex((x) => x.type === 'property' && x.key === k);
      if (i >= 0) cfg.modResults[i].value = v; else cfg.modResults.push({ type: 'property', key: k, value: v });
    };
    set('android.enableMinifyInReleaseBuilds', 'true');
    set('android.enableShrinkResourcesInReleaseBuilds', 'true');
    return cfg;
  });
  config = withDangerousMod(config, ['android', async (cfg) => {
    const f = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
    const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    if (!old.includes('My Life 1.0 (Play edition)')) fs.writeFileSync(f, old + RULES);
    return cfg;
  }]);
  return config;
};
