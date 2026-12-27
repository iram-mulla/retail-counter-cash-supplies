import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const name = config.name || 'Retail Cash Supplies';
  const slug = config.slug || 'retail-cash-supplies';
  const packageName = config.android?.package || 'com.retailcashsupplies.mobile';
  const isStaging = process.env.APP_ENVIRONMENT === 'staging';

  return {
    ...config,
    name: isStaging ? `${name} (Staging)` : name,
    slug: isStaging ? `${slug}-staging` : slug,
    version: config.version || '1.0.0',
    // Distinct deep-link scheme prevents a staging build from hijacking the
    // production auth callback scheme on the same device.
    scheme: isStaging ? 'retailcashsupplies-staging' : 'retailcashsupplies',
    android: {
      ...config.android,
      package: isStaging ? `${packageName}.staging` : packageName,
      scheme: isStaging ? 'retailcashsupplies-staging' : 'retailcashsupplies',
    },
    ios: {
      ...config.ios,
      bundleIdentifier: isStaging
        ? `${config.ios?.bundleIdentifier || packageName}.staging`
        : config.ios?.bundleIdentifier || packageName,
      scheme: isStaging ? 'retailcashsupplies-staging' : 'retailcashsupplies',
    },
  };
};
