// 뾱알림 캐릭터 생성 API (Vercel 서버 함수).
// 보내는 값은 앱에서 고른 선택지(색·표정·장식)뿐이다. 알림 내용은 받지 않는다.
// 환경 변수: IMAGE_API_KEY(필수), IMAGE_API_URL(선택), IMAGE_MODEL(선택)
// IMAGE_API_KEY가 없으면 503을 돌려주고, 앱은 기기 안의 기본 캐릭터를 계속 쓴다.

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

function buildPrompt({ color, mood, accessory }) {
  return [
    'A cute, simple, round mascot character for a mobile app icon.',
    `Body color: ${COLOR_WORDS[color]}.`,
    `Face: ${MOOD_WORDS[mood]}.`,
    `Accessory: ${ACCESSORY_WORDS[accessory]}.`,
    'Flat vector style, thick dark outline, plain white background, centered, no text, no letters.',
  ].join(' ');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const raw = req.body;
  const body = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw || {};
  const { color, mood, accessory } = body;
  if (!(color in COLOR_WORDS) || !(mood in MOOD_WORDS) || !(accessory in ACCESSORY_WORDS)) {
    return res.status(400).json({ error: 'invalid_option' });
  }

  const key = process.env.IMAGE_API_KEY;
  if (!key) {
    return res.status(503).json({ error: 'not_configured' });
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
    });
    if (!upstream.ok) {
      return res.status(502).json({ error: 'upstream_failed' });
    }
    const data = await upstream.json();
    const imageBase64 = data && data.data && data.data[0] && data.data[0].b64_json;
    if (!imageBase64) {
      return res.status(502).json({ error: 'no_image' });
    }
    return res.status(200).json({ imageBase64 });
  } catch (e) {
    return res.status(502).json({ error: 'upstream_error' });
  }
};
