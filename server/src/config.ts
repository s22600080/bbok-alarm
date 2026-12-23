export interface Config {
  port: number;
  dbPath: string;
  imageProvider: 'openai' | 'fake' | 'none';
  imageApiKey: string;
  imageApiUrl: string;
  imageModel: string;
  imageQuality: 'low' | 'medium' | 'high';
  moderation: boolean;
  moderationUrl: string;
  upstreamTimeoutMs: number;
  aiDailyQuota: number;
  globalDailyCap: number;
  registerPerIpHour: number;
  trustProxy: boolean;
  deviceRetentionDays: number;
  webDir: string;
  contactEmail: string;
}

function int(v: string | undefined, d: number): number {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : d;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const p = env.IMAGE_PROVIDER;
  return {
    port: int(env.PORT, 8787),
    dbPath: env.DB_PATH || './data/ppyok.db',
    imageProvider: p === 'openai' || p === 'fake' ? p : 'none',
    imageApiKey: env.IMAGE_API_KEY || '',
    imageApiUrl: env.IMAGE_API_URL || 'https://api.openai.com/v1/images/generations',
    imageModel: env.IMAGE_MODEL || 'gpt-image-1',
    imageQuality: env.IMAGE_QUALITY === 'low' || env.IMAGE_QUALITY === 'high' ? env.IMAGE_QUALITY : 'medium',
    moderation: env.MODERATION !== 'off',
    moderationUrl: env.MODERATION_URL || 'https://api.openai.com/v1/moderations',
    upstreamTimeoutMs: int(env.UPSTREAM_TIMEOUT_MS, 90_000),
    aiDailyQuota: int(env.AI_DAILY_QUOTA, 3),
    globalDailyCap: int(env.GLOBAL_DAILY_CAP, 100),
    registerPerIpHour: int(env.REGISTER_PER_IP_HOUR, 10),
    trustProxy: env.TRUST_PROXY === '1',
    deviceRetentionDays: int(env.DEVICE_RETENTION_DAYS, 180),
    webDir: env.WEB_DIR || '../web',
    contactEmail: /^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/.test(env.CONTACT_EMAIL ?? '') ? env.CONTACT_EMAIL! : '',
  };
}
