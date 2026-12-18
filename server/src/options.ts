// 앱에서 고를 수 있는 선택지. 알림 내용은 어디에도 들어가지 않는다.
export const COLOR_WORDS = {
  lilac: 'soft lilac purple',
  sage: 'soft sage green',
  peach: 'soft peach orange',
  sky: 'soft sky blue',
} as const;
export const MOOD_WORDS = {
  happy: 'a cheerful, friendly expression',
  surprised: 'a surprised, wide-eyed expression',
  calm: 'a calm, relaxed expression',
} as const;
export const ACCESSORY_WORDS = {
  none: 'no accessories',
  ear: 'small round ears on top',
  sparkle: 'a small sparkle beside the head',
  bow: 'a small ribbon bow',
} as const;

export interface CharacterOptions {
  color: keyof typeof COLOR_WORDS;
  mood: keyof typeof MOOD_WORDS;
  accessory: keyof typeof ACCESSORY_WORDS;
}

// 'constructor', '__proto__' 같은 상속 속성 이름이 선택지로 통과하지 못하게 한다.
function has(table: object, v: unknown): boolean {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(table, v);
}

export function parseOptions(body: unknown): CharacterOptions | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (!has(COLOR_WORDS, b.color) || !has(MOOD_WORDS, b.mood) || !has(ACCESSORY_WORDS, b.accessory)) return null;
  return { color: b.color as CharacterOptions['color'], mood: b.mood as CharacterOptions['mood'], accessory: b.accessory as CharacterOptions['accessory'] };
}

export const optionsKey = (o: CharacterOptions) => `${o.color}|${o.mood}|${o.accessory}`;

export function buildPrompt(o: CharacterOptions): string {
  return [
    'A cute, simple, round mascot character for a mobile app icon.',
    `Body color: ${COLOR_WORDS[o.color]}.`,
    `Face: ${MOOD_WORDS[o.mood]}.`,
    `Accessory: ${ACCESSORY_WORDS[o.accessory]}.`,
    'Flat vector style, thick dark outline, plain white background, centered, no text, no letters.',
  ].join(' ');
}
