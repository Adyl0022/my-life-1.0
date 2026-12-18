// Expo's default Metro setup, with one fix: pdf-lib needs tslib's plain CommonJS file (the module build breaks when bundled).
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
const original = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'tslib') return { type: 'sourceFile', filePath: require.resolve('tslib/tslib.js') };
  return (original || context.resolveRequest)(context, moduleName, platform);
};
module.exports = config;
