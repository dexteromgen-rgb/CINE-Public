/**
 * CINE app config. Default = phone/tablet/web (app.json).
 * CINE_TV=1 switches to the Android TV variant: separate package
 * (com.cine.tv, installs beside the phone app), name "CINE TV",
 * landscape, Leanback manifest via plugins/withAndroidTV.js.
 */
module.exports = ({ config }) => {
  if (process.env.CINE_TV !== '1') return config;
  return {
    ...config,
    name: 'CINE TV',
    orientation: 'landscape',
    android: {
      ...config.android,
      package: 'com.cine.tv',
    },
    plugins: [...(config.plugins || []), './plugins/withAndroidTV.js'],
  };
};
