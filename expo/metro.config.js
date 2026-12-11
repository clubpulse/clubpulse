// Lets the app import the shared cricket quote (src/lib/cricket), which lives beside this package.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../src/lib/cricket')];

module.exports = config;
