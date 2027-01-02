import type { ExpoConfig } from 'expo/config';

/** Everything static lives in app.json. This only adds values from the environment. */
export default ({ config }: { config: ExpoConfig }): ExpoConfig => ({
  ...config,
  owner: 'memora_fakehichu',
  scheme: process.env.EXPO_PUBLIC_APP_SCHEME ?? 'memora',
  extra: {
    ...config.extra,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
    backendUrl: process.env.EXPO_PUBLIC_BACKEND_URL ?? '',
    appName: process.env.EXPO_PUBLIC_APP_NAME ?? 'Memora',
  },
});
