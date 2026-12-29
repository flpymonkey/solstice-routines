const fs = require('fs');
const path = require('path');

const flavor = (process.env.APP_FLAVOR || 'solstice').trim().toLowerCase();
const metaPath = path.join(__dirname, 'brands', flavor, 'app-meta.json');

if (!fs.existsSync(metaPath)) {
  throw new Error(
    `Unknown APP_FLAVOR="${flavor}". Expected brand metadata at ${metaPath}`
  );
}

const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
const appGroup = meta.appGroup || `group.${meta.bundleIdentifier}`;
const appleTeamId = (process.env.APPLE_TEAM_ID || '').trim() || undefined;

const deviceActivityPluginConfig = {
  appGroup,
  ...(appleTeamId ? { appleTeamId } : {}),
};

module.exports = {
  expo: {
    name: meta.name,
    slug: meta.slug,
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    backgroundColor: meta.backgroundColor,
    newArchEnabled: true,
    splash: {
      backgroundColor: meta.backgroundColor,
      resizeMode: 'contain',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: meta.bundleIdentifier,
      ...(appleTeamId ? { appleTeamId } : {}),
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: meta.androidPackage,
    },
    web: {
      bundler: 'metro',
      output: 'single',
      name: meta.name,
      shortName: meta.shortName || meta.name,
      backgroundColor: meta.backgroundColor,
      themeColor: meta.themeColor,
    },
    plugins: [
      [
        'expo-build-properties',
        {
          ios: {
            deploymentTarget: '16.0',
          },
        },
      ],
      ['react-native-device-activity', deviceActivityPluginConfig],
    ],
    extra: {
      appFlavor: meta.id,
      appGroup,
    },
  },
};
