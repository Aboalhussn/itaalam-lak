// Release number comes from CI (v1.0.N); app.json holds the rest of the config.
module.exports = ({ config }) => {
  const n = Number(process.env.BUILD_NUMBER || 1);
  return { ...config, version: `1.0.${n}`, android: { ...config.android, versionCode: n } };
};
