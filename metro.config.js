const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enable package exports so Firebase Auth resolves its React Native entry.
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
