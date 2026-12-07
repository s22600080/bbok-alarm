// 뾱알림 캐릭터 생성 API (Vercel 서버 함수).
// 보내는 값은 앱에서 고른 선택지(색·표정·장식)뿐이다. 알림 내용은 받지 않는다.
// 환경 변수: IMAGE_API_KEY(필수), IMAGE_API_URL(선택), IMAGE_MODEL(선택)
// IMAGE_API_KEY가 없으면 503을 돌려주고, 앱은 기기 안의 기본 캐릭터를 계속 쓴다.
//
// 비용 보호:
//  - 입력 조합은 4색 x 3표정 x 4장식 = 48가지뿐이므로, 한 번 만든 결과는 메모리에 캐시한다.
//  - 같은 IP가 1분에 RATE_LIMIT번을 넘기면 429를 돌려준다. (서버리스 인스턴스별 메모리 기준의
//    '최선 노력' 제한이다. 완전한 제한이 필요하면 Vercel WAF/Upstash 같은 공유 저장소를 쓴다.)
//  - 이미지 API를 부르는 요청만 제한에 센다. 캐시에서 답하는 요청은 비용이 없다.

const COLOR_WORDS = {
  lilac: 'soft lilac purple',
  sage: 'soft sage green',
  peach: 'soft peach orange',
  sky: 'soft sky blue',
};
const MOOD_WORDS = {
  happy: 'a cheerful, friendly expression',
  surprised: 'a surprised, wide-eyed expression',
  calm: 'a calm, relaxed expression',
};
const ACCESSORY_WORDS = {
  none: 'no accessories',
  ear: 'small round ears on top',
  sparkle: 'a small sparkle beside the head',
  bow: 'a small ribbon bow',
};

const RATE_LIMIT = 5; // IP당 분당 이미지 생성 횟수
const RATE_WINDOW_MS = 60 * 1000;
const MAX_TRACKED_IPS = 5000;
const UPSTREAM_TIMEOUT_MS = 25 * 1000;

const imageCache = new Map(); // "color|mood|accessory" -> base64
const hits = new Map(); // ip -> [timestamp, ...]

// 'constructor', '__proto__' 같은 상속 속성 이름이 선택지로 통과하지 못하게 한다.
function isOption(table, value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(table, value);
}

function buildPrompt({ color, mood, accessory }) {
  return [
    'A cute, simple, round mascot character for a mobile app icon.',
    `Body color: ${COLOR_WORDS[color]}.`,
    `Face: ${MOOD_WORDS[mood]}.`,
    `Accessory: ${ACCESSORY_WORDS[accessory]}.`,
    'Flat vector style, thick dark outline, plain white background, centered, no text, no letters.',
  ].join(' ');
}

function clientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function overLimit(ip, now) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > MAX_TRACKED_IPS) {
    for (const [key, times] of hits) {
      if (!times.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(key);
    }
    if (hits.size > MAX_TRACKED_IPS) hits.clear();
  }
  return false;
}

function parseBody(raw) {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw || '{}');
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) {
      return null;
    }
  }
  return {};
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const body = parseBody(req.body);
  if (!body) {
    return res.status(400).json({ error: 'invalid_json' });
  }
  const { color, mood, accessory } = body;
  if (!isOption(COLOR_WORDS, color) || !isOption(MOOD_WORDS, mood) || !isOption(ACCESSORY_WORDS, accessory)) {
    return res.status(400).json({ error: 'invalid_option' });
  }

  const cacheKey = `${color}|${mood}|${accessory}`;
  const cached = imageCache.get(cacheKey);
  if (cached) {
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.status(200).json({ imageBase64: cached });
  }

  const key = process.env.IMAGE_API_KEY;
  if (!key) {
    return res.status(503).json({ error: 'not_configured' });
  }

  if (overLimit(clientIp(req), Date.now())) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'rate_limited' });
  }

  try {
    const upstream = await fetch(process.env.IMAGE_API_URL || 'https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.IMAGE_MODEL || 'gpt-image-1',
        prompt: buildPrompt({ color, mood, accessory }),
        size: '1024x1024',
        n: 1,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!upstream.ok) {
      return res.status(502).json({ error: 'upstream_failed' });
    }
    const data = await upstream.json();
    const imageBase64 = data && data.data && data.data[0] && data.data[0].b64_json;
    if (!imageBase64) {
      return res.status(502).json({ error: 'no_image' });
    }
    imageCache.set(cacheKey, imageBase64);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.status(200).json({ imageBase64 });
  } catch (e) {
    return res.status(502).json({ error: 'upstream_error' });
  }
};

// 테스트에서 상태를 비우기 위한 용도.
module.exports._reset = () => {
  imageCache.clear();
  hits.clear();
};
