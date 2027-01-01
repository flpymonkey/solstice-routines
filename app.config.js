const fs = require('fs');
const path = require('path');

const flavor = (process.env.APP_FLAVOR || 'solstice').trim().toLowerCase();
const brandDir = path.join(__dirname, 'brands', flavor);
const metaPath = path.join(brandDir, 'app-meta.json');

if (!fs.existsSync(metaPath)) {
  throw new Error(
    `Unknown APP_FLAVOR="${flavor}". Expected brand metadata at ${metaPath}`
  );
}

const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
const appGroup = meta.appGroup || `group.${meta.bundleIdentifier}`;
const appleTeamId = (process.env.APPLE_TEAM_ID || '').trim() || undefined;
const easProjectId =
  (meta.easProjectId || process.env.EAS_PROJECT_ID || '').trim() || undefined;

const iconPath = `./brands/${flavor}/assets/icon.png`;
const splashPath = `./brands/${flavor}/assets/splash-icon.png`;
const adaptiveIconPath = `./brands/${flavor}/assets/adaptive-icon.png`;
const faviconPath = `./brands/${flavor}/assets/favicon.png`;

const deviceActivityPluginConfig = {
  appGroup,
  ...(appleTeamId ? { appleTeamId } : {}),
};

module.exports = {
  expo: {
    name: meta.name,
    slug: meta.slug,
    version: '1.0.0',
    runtimeVersion: {
      policy: 'appVersion',
    },
    updates: {
      enabled: true,
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      ...(easProjectId ? { url: `https://u.expo.dev/${easProjectId}` } : {}),
    },
    orientation: 'portrait',
    icon: iconPath,
    userInterfaceStyle: 'light',
    backgroundColor: meta.backgroundColor,
    newArchEnabled: true,
    splash: {
      image: splashPath,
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
      adaptiveIcon: {
        foregroundImage: adaptiveIconPath,
        backgroundColor: meta.backgroundColor,
      },
    },
    web: {
      bundler: 'metro',
      output: 'single',
      name: meta.name,
      shortName: meta.shortName || meta.name,
      favicon: faviconPath,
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
      ['expo-notifications', { color: meta.themeColor }],
    ],
    extra: {
      appFlavor: meta.id,
      appGroup,
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    },
  },
};
