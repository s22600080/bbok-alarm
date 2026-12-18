import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { serveStatic } from '@hono/node-server/serve-static';
import { getConnInfo } from '@hono/node-server/conninfo';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { relative } from 'node:path';
import type { Config } from './config.js';
import type { Store } from './db.js';
import { NotConfiguredError, type ImageProvider } from './image.js';
import { buildPrompt, optionsKey, parseOptions } from './options.js';

export interface Deps {
  cfg: Config;
  store: Store;
  provider: ImageProvider;
  now?: () => number;
}

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

type Env = { Variables: { deviceId: string } };

export function createApp({ cfg, store, provider, now = Date.now }: Deps) {
  const app = new Hono<Env>();

  // 기기 등록 남용을 막는 IP별 횟수 제한. IP는 메모리에만 두고 저장하지 않는다.
  const registerHits = new Map<string, number[]>();
  function registerLimited(ip: string, t: number): boolean {
    const recent = (registerHits.get(ip) ?? []).filter((x) => t - x < HOUR);
    if (recent.length >= cfg.registerPerIpHour) {
      registerHits.set(ip, recent);
      return true;
    }
    recent.push(t);
    registerHits.set(ip, recent);
    if (registerHits.size > 10_000) {
      for (const [k, v] of registerHits) if (!v.some((x) => t - x < HOUR)) registerHits.delete(k);
      if (registerHits.size > 10_000) registerHits.clear();
    }
    return false;
  }

  function clientIp(c: Parameters<typeof getConnInfo>[0]): string {
    if (cfg.trustProxy) {
      // 앞단 프록시가 덧붙인 가장 오른쪽 값만 믿는다. 왼쪽 값은 클라이언트가 꾸밀 수 있다.
      const fwd = c.req.header('x-forwarded-for');
      if (fwd) return fwd.split(',').at(-1)!.trim();
    }
    try {
      return getConnInfo(c).remote.address ?? 'unknown';
    } catch {
      return 'unknown';
    }
  }

  const inflightDevices = new Set<string>();
  const inflightKeys = new Map<string, Promise<Buffer>>();

  app.use('*', secureHeaders());
  app.use('/v1/*', bodyLimit({ maxSize: 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }));

  app.get('/healthz', (c) => c.json({ ok: true }));

  app.post('/v1/devices', (c) => {
    const t = now();
    if (registerLimited(clientIp(c), t)) {
      c.header('Retry-After', '3600');
      return c.json({ error: 'rate_limited' }, 429);
    }
    const deviceId = randomUUID();
    const token = randomBytes(32).toString('base64url');
    store.createDevice(deviceId, sha256(token), t);
    return c.json({ deviceId, token }, 201);
  });

  const auth = async (c: import('hono').Context<Env>, next: () => Promise<void>) => {
    const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(c.req.header('authorization') ?? '');
    const id = m ? store.deviceIdByTokenHash(sha256(m[1]!)) : null;
    if (!id) return c.json({ error: 'unauthorized' }, 401);
    store.touch(id, now());
    c.set('deviceId', id);
    await next();
  };

  function quota(deviceId: string) {
    const t = now();
    const { count, oldest } = store.recentGenerations(deviceId, t);
    return {
      aiLimit: cfg.aiDailyQuota,
      aiRemaining: Math.max(0, cfg.aiDailyQuota - count),
      resetsAt: count > 0 && oldest !== null ? new Date(oldest + DAY).toISOString() : null,
      retryAfterSec: oldest !== null ? Math.max(1, Math.ceil((oldest + DAY - t) / 1000)) : 0,
    };
  }

  app.get('/v1/me', auth, (c) => {
    const id = c.get('deviceId');
    const { aiLimit, aiRemaining, resetsAt } = quota(id);
    return c.json({ deviceId: id, aiLimit, aiRemaining, resetsAt });
  });

  // 데이터 삭제: 이 기기 등록과 사용 기록을 모두 지운다. 서버에는 알림 내용이 없다.
  app.delete('/v1/me', auth, (c) => {
    store.deleteDevice(c.get('deviceId'));
    return c.body(null, 204);
  });

  app.post('/v1/characters', auth, async (c) => {
    const body = await c.req.json().catch(() => null);
    const options = parseOptions(body);
    if (!options) return c.json({ error: 'invalid_option' }, 400);

    const key = optionsKey(options);
    const cached = store.getCharacter(key);
    if (cached) return c.json({ imageBase64: cached.toString('base64'), cached: true });

    const deviceId = c.get('deviceId');
    const q = quota(deviceId);
    if (q.aiRemaining <= 0) {
      c.header('Retry-After', String(q.retryAfterSec));
      return c.json({ error: 'quota_exceeded', retryAfterSec: q.retryAfterSec }, 429);
    }
    if (inflightDevices.has(deviceId)) return c.json({ error: 'busy' }, 429);

    let job = inflightKeys.get(key);
    const owner = !job;
    if (!job) {
      inflightDevices.add(deviceId);
      job = provider.generate(buildPrompt(options)).then((png) => {
        if (png.length < 8 || !png.subarray(0, 4).equals(PNG_SIGNATURE)) throw new Error('not a png');
        return png;
      });
      inflightKeys.set(key, job);
    }
    try {
      const png = await job;
      if (owner) {
        store.putCharacter(key, png, now());
        store.addGeneration(deviceId, now()); // 성공했을 때만 센다.
      }
      return c.json({ imageBase64: png.toString('base64'), cached: false });
    } catch (e) {
      if (e instanceof NotConfiguredError) return c.json({ error: 'not_configured' }, 503);
      console.error('character generation failed:', e instanceof Error ? e.message : e);
      return c.json({ error: 'upstream_failed' }, 502);
    } finally {
      if (owner) {
        inflightKeys.delete(key);
        inflightDevices.delete(deviceId);
      }
    }
  });

  // 정적 웹(개인정보처리방침, 시안). API 경로가 먼저 처리된 뒤에만 온다.
  const root = relative(process.cwd(), cfg.webDir) || '.';
  app.use('/*', serveStatic({ root }));

  app.notFound((c) => (c.req.path.startsWith('/v1/') ? c.json({ error: 'not_found' }, 404) : c.text('Not Found', 404)));
  app.onError((e, c) => {
    console.error('unhandled error:', e instanceof Error ? e.message : e);
    return c.json({ error: 'internal' }, 500);
  });

  return app;
}
