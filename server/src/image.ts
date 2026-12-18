import type { Config } from './config.js';

export class NotConfiguredError extends Error {}
export class UpstreamError extends Error {}
/** 내용 정책에 걸려 만들 수 없는 설명. */
export class RejectedError extends Error {}

export interface ImageProvider {
  /** PNG 바이트를 돌려준다. */
  generate(prompt: string): Promise<Buffer>;
  /** 사용자가 적은 설명이 괜찮은지 미리 확인한다. 없으면 건너뛴다. 확인하지 못하면 UpstreamError. */
  check?(text: string): Promise<boolean>;
}

// 1x1 투명 PNG. 개발·시험용 fake 공급자가 쓴다.
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==',
  'base64'
);

export function createProvider(cfg: Config): ImageProvider {
  if (cfg.imageProvider === 'fake') {
    return { generate: async () => TINY_PNG, check: async (t) => !t.includes('BLOCKME') };
  }
  if (cfg.imageProvider === 'none' || !cfg.imageApiKey) {
    return {
      generate: async () => {
        throw new NotConfiguredError('image provider is not configured');
      },
    };
  }
  const headers = { Authorization: `Bearer ${cfg.imageApiKey}`, 'Content-Type': 'application/json' };
  return {
    async check(text: string): Promise<boolean> {
      if (!cfg.moderation) return true;
      let res: Response;
      try {
        res = await fetch(cfg.moderationUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ model: 'omni-moderation-latest', input: text }),
          signal: AbortSignal.timeout(cfg.upstreamTimeoutMs),
        });
      } catch {
        throw new UpstreamError('moderation request failed');
      }
      if (!res.ok) throw new UpstreamError(`moderation http ${res.status}`);
      const data = (await res.json().catch(() => null)) as { results?: { flagged?: boolean }[] } | null;
      const flagged = data?.results?.[0]?.flagged;
      if (typeof flagged !== 'boolean') throw new UpstreamError('moderation returned no verdict');
      return !flagged;
    },
    async generate(prompt: string): Promise<Buffer> {
      let res: Response;
      try {
        res = await fetch(cfg.imageApiUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: cfg.imageModel,
            prompt,
            size: '1024x1024',
            n: 1,
            // 투명 배경 PNG는 gpt-image 계열이 지원한다. 다른 모델에는 보내지 않는다.
            ...(cfg.imageModel.startsWith('gpt-image') ? { background: 'transparent', output_format: 'png', quality: cfg.imageQuality } : {}),
          }),
          signal: AbortSignal.timeout(cfg.upstreamTimeoutMs),
        });
      } catch {
        throw new UpstreamError('upstream request failed');
      }
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
        if (res.status === 400 && err?.error?.code === 'moderation_blocked') throw new RejectedError('blocked by upstream');
        throw new UpstreamError(`upstream http ${res.status}`);
      }
      const data = (await res.json().catch(() => null)) as { data?: { b64_json?: string }[] } | null;
      const b64 = data?.data?.[0]?.b64_json;
      if (!b64) throw new UpstreamError('upstream returned no image');
      return Buffer.from(b64, 'base64');
    },
  };
}
