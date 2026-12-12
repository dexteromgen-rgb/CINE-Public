const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Android TV (Leanback) configuration for the CINE TV variant.
 * Only applied when CINE_TV=1 (see app.config.js), so the phone
 * build is unchanged.
 */
function withAndroidTV(config) {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    // TV features: leanback + no touchscreen requirement.
    manifest['uses-feature'] = manifest['uses-feature'] || [];
    const addFeature = (name) => {
      if (!manifest['uses-feature'].some((f) => f.$['android:name'] === name)) {
        manifest['uses-feature'].push({
          $: { 'android:name': name, 'android:required': 'false' },
        });
      }
    };
    addFeature('android.software.leanback');
    addFeature('android.hardware.touchscreen');

    const application = manifest.application[0];
    // TV banner shown on the Android TV home screen.
    application.$['android:banner'] = '@drawable/tv_banner';

    const mainActivity = application.activity.find(
      (a) => a.$['android:name'] === '.MainActivity',
    );
    if (mainActivity) {
      mainActivity.$['android:screenOrientation'] = 'landscape';
      mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];
      const hasLeanback = mainActivity['intent-filter'].some((filter) =>
        (filter.category || []).some(
          (c) => c.$['android:name'] === 'android.intent.category.LEANBACK_LAUNCHER',
        ),
      );
      if (!hasLeanback) {
        mainActivity['intent-filter'].push({
          action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
          category: [
            { $: { 'android:name': 'android.intent.category.LEANBACK_LAUNCHER' } },
          ],
        });
      }
    }
    return config;
  });

  // Copy the 320x180 banner into drawable resources.
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const src = path.join(config.modRequest.projectRoot, 'assets', 'tv-banner.png');
      const destDir = path.join(
        config.modRequest.platformProjectRoot,
        'app/src/main/res/drawable',
      );
      fs.mkdirSync(destDir, { recursive: true });
      fs.copyFileSync(src, path.join(destDir, 'tv_banner.png'));
      return config;
    },
  ]);

  return config;
}

module.exports = withAndroidTV;
