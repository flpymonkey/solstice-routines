const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const flavor = (process.env.APP_FLAVOR || 'solstice').trim().toLowerCase();
const brandDir = path.resolve(__dirname, 'brands', flavor);

const config = getDefaultConfig(__dirname);

// Partition Metro's transform/resolution cache per flavor so switching skins
// never serves stale modules from another brand.
config.cacheVersion = `flavor-${flavor}`;

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@brand' || moduleName.startsWith('@brand/')) {
    const subPath =
      moduleName === '@brand' ? 'index' : moduleName.slice('@brand/'.length);
    const target = path.join(brandDir, subPath);
    return context.resolveRequest(context, target, platform);
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
