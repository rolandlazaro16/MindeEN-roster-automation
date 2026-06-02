function requireEnv(name: string, value: string | undefined): string {
  if (!value?.trim()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Missing required environment variable: ${name}`);
    }
    return '';
  }
  return value.trim();
}

export const appConfig = {
  apiUrl: requireEnv('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:3001',
  wsUrl: requireEnv('NEXT_PUBLIC_WS_URL', process.env.NEXT_PUBLIC_WS_URL) || 'http://localhost:3001',
  appName: process.env.NEXT_PUBLIC_APP_NAME || 'Minden Roster Automation',
  defaultLocale: (process.env.NEXT_PUBLIC_DEFAULT_LOCALE as 'sw' | 'en') || 'sw',
};
