import type { Config } from './config.js';

export class NotConfiguredError extends Error {}
export class UpstreamError extends Error {}

export interface ImageProvider {
  /** PNG 바이트를 돌려준다. */
  generate(prompt: string): Promise<Buffer>;
}

// 1x1 투명 PNG. 개발·시험용 fake 공급자가 쓴다.
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==',
  'base64'
);

export function createProvider(cfg: Config): ImageProvider {
  if (cfg.imageProvider === 'fake') return { generate: async () => TINY_PNG };
  if (cfg.imageProvider === 'none' || !cfg.imageApiKey) {
    return {
      generate: async () => {
        throw new NotConfiguredError('image provider is not configured');
      },
    };
  }
  return {
    async generate(prompt: string): Promise<Buffer> {
      let res: Response;
      try {
        res = await fetch(cfg.imageApiUrl, {
          method: 'POST',
          headers: { Authorization: `Bearer ${cfg.imageApiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: cfg.imageModel, prompt, size: '1024x1024', n: 1 }),
          signal: AbortSignal.timeout(cfg.upstreamTimeoutMs),
        });
      } catch {
        throw new UpstreamError('upstream request failed');
      }
      if (!res.ok) throw new UpstreamError(`upstream http ${res.status}`);
      const data = (await res.json().catch(() => null)) as { data?: { b64_json?: string }[] } | null;
      const b64 = data?.data?.[0]?.b64_json;
      if (!b64) throw new UpstreamError('upstream returned no image');
      return Buffer.from(b64, 'base64');
    },
  };
}
