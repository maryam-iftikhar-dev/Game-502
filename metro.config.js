const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Expo SDK 52 needs this enabled to resolve Firebase Auth's React Native entry.
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
