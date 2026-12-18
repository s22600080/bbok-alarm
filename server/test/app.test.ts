import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';
import { Store } from '../src/db.js';
import { NotConfiguredError, UpstreamError, type ImageProvider } from '../src/image.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==',
  'base64'
);

function setup(over: Partial<Config> = {}, provider?: ImageProvider) {
  const cfg = { ...loadConfig({}), dbPath: ':memory:', aiDailyQuota: 2, registerPerIpHour: 100, ...over };
  const store = new Store(':memory:');
  let clock = 1_800_000_000_000;
  const calls = { n: 0 };
  const prov: ImageProvider =
    provider ?? {
      generate: async () => {
        calls.n++;
        return PNG;
      },
    };
  const app = createApp({ cfg, store, provider: prov, now: () => clock });
  const advance = (ms: number) => (clock += ms);
  return { app, store, calls, advance };
}

type App = ReturnType<typeof setup>['app'];

async function register(app: App) {
  const res = await app.request('/v1/devices', { method: 'POST' });
  assert.equal(res.status, 201);
  return (await res.json()) as { deviceId: string; token: string };
}

const post = (app: App, path: string, token: string | null, body: unknown) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const opts = (color = 'lilac', mood = 'happy', accessory = 'none') => ({ color, mood, accessory });

test('healthz', async () => {
  const { app } = setup();
  const res = await app.request('/healthz');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('기기 등록은 서로 다른 토큰을 주고 토큰으로 /v1/me를 부를 수 있다', async () => {
  const { app } = setup();
  const a = await register(app);
  const b = await register(app);
  assert.notEqual(a.token, b.token);
  const me = await app.request('/v1/me', { headers: { authorization: `Bearer ${a.token}` } });
  assert.equal(me.status, 200);
  const body = (await me.json()) as Record<string, unknown>;
  assert.equal(body.deviceId, a.deviceId);
  assert.equal(body.aiRemaining, 2);
  assert.equal(body.resetsAt, null);
});

test('인증이 없거나 틀리면 401', async () => {
  const { app } = setup();
  for (const h of [undefined, 'Bearer x', 'Bearer ' + 'a'.repeat(43), 'Basic abc']) {
    const res = await app.request('/v1/me', { headers: h ? { authorization: h } : {} });
    assert.equal(res.status, 401, String(h));
  }
  assert.equal((await post(app, '/v1/characters', null, opts())).status, 401);
});

test('기기 등록은 IP별로 제한한다', async () => {
  const { app } = setup({ registerPerIpHour: 2 });
  assert.equal((await app.request('/v1/devices', { method: 'POST' })).status, 201);
  assert.equal((await app.request('/v1/devices', { method: 'POST' })).status, 201);
  const third = await app.request('/v1/devices', { method: 'POST' });
  assert.equal(third.status, 429);
  assert.equal(third.headers.get('retry-after'), '3600');
});

test('잘못된 선택지는 400 (상속 속성 이름 포함)', async () => {
  const { app, calls } = setup();
  const { token } = await register(app);
  const bad = [
    {},
    opts('red'),
    opts('lilac', 'angry'),
    opts('lilac', 'happy', 'crown'),
    opts('constructor'),
    opts('__proto__'),
    { color: 1, mood: 'happy', accessory: 'none' },
    'not json',
    'null',
    '[]',
  ];
  for (const b of bad) assert.equal((await post(app, '/v1/characters', token, b)).status, 400, JSON.stringify(b));
  assert.equal(calls.n, 0);
});

test('만든 캐릭터는 저장되어 다른 기기가 받아도 다시 만들지 않고 횟수도 안 센다', async () => {
  const { app, calls } = setup();
  const a = await register(app);
  const b = await register(app);
  const first = await post(app, '/v1/characters', a.token, opts());
  assert.equal(first.status, 200);
  const j1 = (await first.json()) as { imageBase64: string; cached: boolean };
  assert.equal(j1.cached, false);
  assert.equal(Buffer.from(j1.imageBase64, 'base64').subarray(1, 4).toString(), 'PNG');

  const second = await post(app, '/v1/characters', b.token, opts());
  assert.equal(((await second.json()) as { cached: boolean }).cached, true);
  assert.equal(calls.n, 1);

  const meB = (await (await app.request('/v1/me', { headers: { authorization: `Bearer ${b.token}` } })).json()) as { aiRemaining: number };
  assert.equal(meB.aiRemaining, 2);
  const meA = (await (await app.request('/v1/me', { headers: { authorization: `Bearer ${a.token}` } })).json()) as { aiRemaining: number; resetsAt: string };
  assert.equal(meA.aiRemaining, 1);
  assert.ok(meA.resetsAt);
});

test('새로 만드는 횟수는 24시간에 AI_DAILY_QUOTA번까지, 시간이 지나면 풀린다', async () => {
  const { app, calls, advance } = setup();
  const { token } = await register(app);
  assert.equal((await post(app, '/v1/characters', token, opts('lilac'))).status, 200);
  assert.equal((await post(app, '/v1/characters', token, opts('sage'))).status, 200);
  const over = await post(app, '/v1/characters', token, opts('peach'));
  assert.equal(over.status, 429);
  assert.equal(((await over.json()) as { error: string }).error, 'quota_exceeded');
  assert.ok(Number(over.headers.get('retry-after')) > 0);
  assert.equal(calls.n, 2);
  // 이미 만든 조합은 한도와 상관없이 받는다.
  assert.equal((await post(app, '/v1/characters', token, opts('lilac'))).status, 200);

  advance(24 * 60 * 60 * 1000 + 1000);
  assert.equal((await post(app, '/v1/characters', token, opts('peach'))).status, 200);
});

test('외부 서비스가 실패하면 502이고 횟수를 쓰지 않는다', async () => {
  const { app } = setup({}, {
    generate: async () => {
      throw new UpstreamError('boom');
    },
  });
  const { token } = await register(app);
  for (let i = 0; i < 4; i++) assert.equal((await post(app, '/v1/characters', token, opts())).status, 502);
  const me = (await (await app.request('/v1/me', { headers: { authorization: `Bearer ${token}` } })).json()) as { aiRemaining: number };
  assert.equal(me.aiRemaining, 2);
});

test('공급자가 설정되지 않았으면 503', async () => {
  const { app } = setup({}, {
    generate: async () => {
      throw new NotConfiguredError('x');
    },
  });
  const { token } = await register(app);
  assert.equal((await post(app, '/v1/characters', token, opts())).status, 503);
});

test('PNG가 아닌 결과는 저장하지 않고 502', async () => {
  const { app, store } = setup({}, { generate: async () => Buffer.from('<html>nope</html>') });
  const { token } = await register(app);
  assert.equal((await post(app, '/v1/characters', token, opts())).status, 502);
  assert.equal(store.getCharacter('lilac|happy|none'), null);
});

test('같은 조합을 동시에 요청하면 외부 호출은 한 번뿐이다', async () => {
  let n = 0;
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const { app } = setup({}, {
    generate: async () => {
      n++;
      await gate;
      return PNG;
    },
  });
  const a = await register(app);
  const b = await register(app);
  const p1 = post(app, '/v1/characters', a.token, opts());
  await new Promise((r) => setTimeout(r, 20));
  const p2 = post(app, '/v1/characters', b.token, opts());
  await new Promise((r) => setTimeout(r, 20));
  release();
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.equal(n, 1);
});

test('한 기기가 동시에 서로 다른 조합 두 개를 만들 수는 없다', async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const { app } = setup({ aiDailyQuota: 5 }, { generate: async () => (await gate, PNG) });
  const { token } = await register(app);
  const p1 = post(app, '/v1/characters', token, opts('lilac'));
  await new Promise((r) => setTimeout(r, 20));
  const busy = await post(app, '/v1/characters', token, opts('sage'));
  assert.equal(busy.status, 429);
  assert.equal(((await busy.json()) as { error: string }).error, 'busy');
  release();
  assert.equal((await p1).status, 200);
});

test('DELETE /v1/me는 기기와 사용 기록을 지우고 토큰을 무효로 만든다', async () => {
  const { app, store } = setup();
  const { token, deviceId } = await register(app);
  await post(app, '/v1/characters', token, opts());
  const del = await app.request('/v1/me', { method: 'DELETE', headers: { authorization: `Bearer ${token}` } });
  assert.equal(del.status, 204);
  assert.equal((await app.request('/v1/me', { headers: { authorization: `Bearer ${token}` } })).status, 401);
  assert.equal(store.recentGenerations(deviceId, 1_800_000_000_000).count, 0);
  // 같은 요청을 다시 보내도 안전하다.
  assert.equal((await app.request('/v1/me', { method: 'DELETE', headers: { authorization: `Bearer ${token}` } })).status, 401);
});

test('너무 큰 본문은 413', async () => {
  const { app } = setup();
  const { token } = await register(app);
  const res = await post(app, '/v1/characters', token, JSON.stringify({ x: 'a'.repeat(5000) }));
  assert.equal(res.status, 413);
});

test('오래 쓰지 않은 기기는 자동으로 지운다', async () => {
  const { app, store, advance } = setup();
  const { token } = await register(app);
  const t = advance(200 * 24 * 60 * 60 * 1000);
  assert.equal(store.purgeInactive(t - 180 * 24 * 60 * 60 * 1000), 1);
  assert.equal((await app.request('/v1/me', { headers: { authorization: `Bearer ${token}` } })).status, 401);
});

test('정적 웹을 서빙하고 상위 폴더는 내보내지 않는다', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ppyok-web-'));
  writeFileSync(join(dir, 'privacy.html'), '<h1>privacy</h1>');
  const { app } = setup({ webDir: dir });
  const ok = await app.request('/privacy.html');
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /privacy/);
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json']) {
    const res = await app.request(p);
    assert.notEqual(res.status, 200, p);
  }
  assert.equal((await app.request('/v1/nope')).status, 404);
});
