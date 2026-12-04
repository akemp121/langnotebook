const appConfig = require('./app.json').expo;
const rawApiOrigin = process.env.EXPO_PUBLIC_API_ORIGIN?.trim().replace(/\/$/, '');
const androidPackage = process.env.ANDROID_PACKAGE?.trim() || 'com.langnotebook.app';
if (!/^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/.test(androidPackage)) {
  throw new Error('ANDROID_PACKAGE must be a valid Android application ID.');
}
const easProfile = process.env.EAS_BUILD_PROFILE;
const productionBuild = process.env.NODE_ENV === 'production' || Boolean(easProfile && easProfile !== 'development');
let apiOrigin;

if (rawApiOrigin) {
  let parsedOrigin;
  try {
    parsedOrigin = new URL(rawApiOrigin);
  } catch {
    throw new Error('EXPO_PUBLIC_API_ORIGIN must be a valid HTTPS origin.');
  }
  if (parsedOrigin.protocol !== 'https:' || parsedOrigin.origin !== rawApiOrigin) {
    throw new Error('EXPO_PUBLIC_API_ORIGIN must be an HTTPS origin without a path.');
  }
  apiOrigin = parsedOrigin.origin;
}
if (productionBuild && !apiOrigin) {
  throw new Error('Set EXPO_PUBLIC_API_ORIGIN to the deployed HTTPS API origin for production builds.');
}

module.exports = () => ({
  ...appConfig,
  android: {
    ...appConfig.android,
    package: androidPackage,
  },
  web: {
    ...appConfig.web,
    output: 'server',
  },
  plugins: appConfig.plugins.map((plugin) => {
    if (plugin === 'expo-router') {
      return apiOrigin ? ['expo-router', { origin: apiOrigin }] : 'expo-router';
    }
    return plugin;
  }),
});
