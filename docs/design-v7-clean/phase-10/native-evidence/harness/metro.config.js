// Scratch preview harness only (not part of the repository): bundles the Expo app for the web with native-only modules stubbed.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../src/lib')];
const stub = path.resolve(__dirname, 'web-stub.js');
const STUBS = ['react-native-webview', '@kingstinct/react-native-healthkit', 'react-native-health-connect', 'react-native-nitro-modules', 'expo-background-task', 'expo-task-manager', 'expo-sensors', 'expo-notifications', 'expo-updates'];
const orig = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (platform === 'web' && STUBS.some((s) => name === s || name.startsWith(s + '/'))) return { type: 'sourceFile', filePath: stub };
  return (orig || ctx.resolveRequest)(ctx, name, platform);
};
module.exports = config;
