export interface CharacterParts {
  shape: string;
  color: string;
  color2: string;
  accent: string;
  pattern: string;
  eyes: string;
  mouth: string;
  cheeks: string;
  face: string;
  neck: string;
  fx: string;
  ears: string;
  top: string;
  wings: string;
  sticker: string;
  stkx: number;
  stky: number;
  stks: number;
  stkr: number;
}

export type PartCategory =
  | "shape"
  | "pattern"
  | "wings"
  | "eyes"
  | "mouth"
  | "cheeks"
  | "face"
  | "ears"
  | "top"
  | "neck"
  | "fx"
  | "sticker";

export type CharacterPersonality =
  | "friendly"
  | "calm"
  | "energetic"
  | "minimal"
  | "tsundere"
  | "poetic";

export type CharacterMood = "idle" | "pop" | "urgent" | "waiting" | "dnd" | "celebrate";

export const DEFAULT_PARTS: CharacterParts = {
  shape: "round",
  color: "#C6B2E7",
  color2: "#FFFFFF",
  accent: "#F2A65A",
  pattern: "none",
  eyes: "dot",
  mouth: "smile",
  cheeks: "blush",
  face: "none",
  neck: "none",
  fx: "none",
  ears: "none",
  top: "dot",
  wings: "none",
  sticker: "none",
  stkx: 92,
  stky: 48,
  stks: 1,
  stkr: 0,
};

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const COLOR_SWATCHES: ColorSwatch[] = [
  { name: "라일락", hex: "#C6B2E7" },
  { name: "세이지", hex: "#B7C8A1" },
  { name: "살구", hex: "#E9BD9F" },
  { name: "하늘", hex: "#A9CBE8" },
  { name: "분홍", hex: "#F3B6CE" },
  { name: "레몬", hex: "#F5E08E" },
  { name: "민트", hex: "#A8DEC9" },
  { name: "코랄", hex: "#F0A28F" },
  { name: "보라", hex: "#9B7FD6" },
  { name: "하양", hex: "#FFFFFF" },
  { name: "회색", hex: "#BDB8C4" },
  { name: "먹색", hex: "#5A4D66" },
];

export const PART_OPTIONS: Record<PartCategory, string[]> = {
  shape: ["round", "tall", "wide", "square", "drop", "bean", "tri", "cloud"],
  pattern: ["none", "belly", "star", "heart", "spots"],
  wings: ["none", "angel", "bat", "butterfly"],
  eyes: [
    "dot",
    "shiny",
    "round",
    "arc",
    "sleepy",
    "wink",
    "star",
    "heart",
    "cat",
    "tear",
    "cross",
    "lash",
    "dizzy",
    "sparkle",
    "curious",
    "determined",
  ],
  mouth: [
    "smile",
    "cat",
    "open",
    "o",
    "flat",
    "tongue",
    "grin",
    "sad",
    "yawn",
    "whistle",
    "smirk",
    "wavy",
  ],
  cheeks: ["none", "blush", "freckle", "round"],
  face: ["none", "round", "sun", "heart", "patch", "mustache", "mask"],
  ears: ["none", "cat", "bunny", "bear", "horn"],
  top: ["none", "dot", "sprout", "halo", "crown", "party", "bow", "flower", "beanie", "starant", "heartant", "cap"],
  neck: ["none", "scarf", "bowtie", "bell", "pearls", "tie", "ribbon"],
  fx: ["none", "sparkle", "hearts", "notes", "bubbles", "snow"],
  sticker: ["none", "star", "heart", "bolt", "flower", "moon", "plaster"],
};

export const PART_NAMES: Record<PartCategory, Record<string, string>> = {
  shape: {
    round: "동글이",
    tall: "길쭉이",
    wide: "납작이",
    square: "네모",
    drop: "물방울",
    bean: "콩",
    tri: "주먹밥",
    cloud: "구름",
  },
  pattern: {
    none: "없음",
    belly: "배",
    star: "이마 별",
    heart: "이마 하트",
    spots: "점점이",
  },
  wings: {
    none: "없음",
    angel: "천사 날개",
    bat: "박쥐 날개",
    butterfly: "나비 날개",
  },
  eyes: {
    dot: "동그랗게",
    shiny: "반짝",
    round: "눈동자",
    arc: "웃는 눈",
    sleepy: "졸린 눈",
    wink: "윙크",
    star: "별",
    heart: "하트",
    cat: "고양이",
    tear: "눈물",
    cross: "엑스",
    lash: "속눈썹",
    dizzy: "어질어질",
    sparkle: "초롱초롱",
    curious: "호기심",
    determined: "의욕 불끈",
  },
  mouth: {
    smile: "방긋",
    cat: "고양이",
    open: "활짝",
    o: "오",
    flat: "무표정",
    tongue: "메롱",
    grin: "이빨",
    sad: "시무룩",
    yawn: "하품",
    whistle: "휘파람",
    smirk: "씨익",
    wavy: "오물오물",
  },
  cheeks: {
    none: "없음",
    blush: "홍조",
    freckle: "주근깨",
    round: "진한 볼",
  },
  face: {
    none: "없음",
    round: "동그란 안경",
    sun: "선글라스",
    heart: "하트 안경",
    patch: "안대",
    mustache: "수염",
    mask: "마스크",
  },
  ears: {
    none: "없음",
    cat: "고양이 귀",
    bunny: "토끼 귀",
    bear: "곰 귀",
    horn: "뿔",
  },
  top: {
    none: "없음",
    dot: "더듬이",
    sprout: "새싹",
    halo: "천사 고리",
    crown: "왕관",
    party: "고깔",
    bow: "리본",
    flower: "꽃",
    beanie: "비니",
    starant: "별 더듬이",
    heartant: "하트 더듬이",
    cap: "야구모자",
  },
  neck: {
    none: "없음",
    scarf: "목도리",
    bowtie: "나비넥타이",
    bell: "방울 목걸이",
    pearls: "진주",
    tie: "넥타이",
    ribbon: "리본 목걸이",
  },
  fx: {
    none: "없음",
    sparkle: "반짝이",
    hearts: "하트",
    notes: "음표",
    bubbles: "방울",
    snow: "눈송이",
  },
  sticker: {
    none: "없음",
    star: "별",
    heart: "하트",
    bolt: "번개",
    flower: "꽃",
    moon: "달",
    plaster: "반창고",
  },
};

/** [topY, earY, earScaleX, neckY, neckScaleX, wingShiftX] */
export const SHAPE_GEO: Record<string, [number, number, number, number, number, number]> = {
  round: [30, 0, 1, 0, 1, 0],
  tall: [22, -9.3, 0.71, 4, 0.8, 8],
  wide: [42, 9.7, 1.14, 0, 1.05, -8],
  square: [32, -3, 1, 2, 1, 0],
  drop: [16, -6.4, 0.5, 2, 0.9, 0],
  bean: [33, 4, 1, 2, 1, 0],
  tri: [22, -8, 0.45, 2, 1, 12],
  cloud: [28, 5, 1, 0, 1, 0],
};

export interface CharacterPreset {
  id: string;
  name: string;
  tagline: string;
  parts: CharacterParts;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: "ppyok",
    name: "뾱이",
    tagline: "오리지널 라일락 알림 요정",
    parts: { ...DEFAULT_PARTS },
  },
  {
    id: "sprout",
    name: "새싹이",
    tagline: "산뜻하게 챙겨주는 초록 친구",
    parts: {
      ...DEFAULT_PARTS,
      shape: "drop",
      color: "#B7C8A1",
      eyes: "arc",
      top: "sprout",
      pattern: "belly",
    },
  },
  {
    id: "nyang",
    name: "냥이",
    tagline: "방울 울리며 알려주는 고양이",
    parts: {
      ...DEFAULT_PARTS,
      color: "#E9BD9F",
      eyes: "cat",
      mouth: "cat",
      ears: "cat",
      top: "none",
      neck: "bell",
    },
  },
  {
    id: "toto",
    name: "토토",
    tagline: "귀 쫑긋 중요한 일만 쏙쏙",
    parts: {
      ...DEFAULT_PARTS,
      shape: "tall",
      color: "#F3B6CE",
      eyes: "shiny",
      ears: "bunny",
      top: "none",
      neck: "ribbon",
      accent: "#FFFFFF",
    },
  },
  {
    id: "cloud",
    name: "구름이",
    tagline: "조용하고 포근한 틈새 지킴이",
    parts: {
      ...DEFAULT_PARTS,
      shape: "cloud",
      color: "#A9CBE8",
      eyes: "sleepy",
      mouth: "flat",
      top: "none",
      fx: "bubbles",
    },
  },
  {
    id: "king",
    name: "임금님",
    tagline: "놓친 일정도 당당하게 보고",
    parts: {
      ...DEFAULT_PARTS,
      shape: "wide",
      color: "#F5E08E",
      eyes: "round",
      mouth: "grin",
      top: "crown",
      neck: "bowtie",
      accent: "#E07A5F",
    },
  },
  {
    id: "angel",
    name: "천사",
    tagline: "방해 없이 살며시 내려오는 천사",
    parts: {
      ...DEFAULT_PARTS,
      color: "#FFFFFF",
      eyes: "shiny",
      mouth: "o",
      top: "halo",
      wings: "angel",
      fx: "sparkle",
    },
  },
  {
    id: "devil",
    name: "꼬마 악마",
    tagline: "깜빡한 마감은 절대 안 봐줘요",
    parts: {
      ...DEFAULT_PARTS,
      shape: "square",
      color: "#9B7FD6",
      eyes: "wink",
      mouth: "tongue",
      ears: "horn",
      top: "none",
      wings: "bat",
    },
  },
  {
    id: "winter",
    name: "겨울이",
    tagline: "포근한 목도리를 두른 콩 친구",
    parts: {
      ...DEFAULT_PARTS,
      shape: "bean",
      color: "#A8DEC9",
      eyes: "dot",
      top: "beanie",
      neck: "scarf",
      fx: "snow",
      accent: "#F0A28F",
    },
  },
  {
    id: "sleepy-bear",
    name: "졸린 곰",
    tagline: "방해금지 시간을 칼같이 지켜요",
    parts: {
      ...DEFAULT_PARTS,
      shape: "round",
      color: "#E9BD9F",
      eyes: "sleepy",
      mouth: "flat",
      cheeks: "round",
      ears: "bear",
      top: "beanie",
      neck: "scarf",
      accent: "#6B8FD4",
    },
  },
  {
    id: "hip-rice",
    name: "힙한 주먹밥",
    tagline: "선글라스 쓰고 여유롭게 알림 체크",
    parts: {
      ...DEFAULT_PARTS,
      shape: "tri",
      color: "#A8DEC9",
      eyes: "dot",
      mouth: "flat",
      face: "sun",
      top: "starant",
      fx: "notes",
    },
  },
  {
    id: "butterfly-fairy",
    name: "나비 요정",
    tagline: "화사하게 날아오는 메신저 요정",
    parts: {
      ...DEFAULT_PARTS,
      shape: "wide",
      color: "#A9CBE8",
      eyes: "round",
      mouth: "o",
      cheeks: "freckle",
      top: "flower",
      neck: "bowtie",
      wings: "butterfly",
      fx: "bubbles",
      accent: "#F0A28F",
    },
  },
  {
    id: "tsundere-cat",
    name: "새침냥",
    tagline: "무심한 척해도 알림은 끝까지 챙기는 츤데레",
    parts: {
      ...DEFAULT_PARTS,
      shape: "round",
      color: "#E9BD9F",
      eyes: "curious",
      mouth: "smirk",
      cheeks: "blush",
      ears: "cat",
      top: "none",
      neck: "bell",
      accent: "#C92A3E",
    },
  },
  {
    id: "dreamy-poet",
    name: "달빛시인",
    tagline: "고요한 틈새에 쪽지를 건네는 몽글한 친구",
    parts: {
      ...DEFAULT_PARTS,
      shape: "cloud",
      color: "#C6B2E7",
      eyes: "sparkle",
      mouth: "wavy",
      cheeks: "blush",
      top: "halo",
      fx: "sparkle",
      sticker: "moon",
      stkx: 90,
      stky: 44,
      stks: 1.0,
      stkr: -12,
    },
  },
];

export function sanitizeParts(raw: unknown): CharacterParts {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_PARTS };
  }
  const obj = raw as Record<string, unknown>;
  const pickOpt = (cat: PartCategory, fallback: string): string => {
    const val = obj[cat];
    return typeof val === "string" && PART_OPTIONS[cat].includes(val) ? val : fallback;
  };
  const pickColor = (key: string, fallback: string): string => {
    const val = obj[key];
    return typeof val === "string" && /^#[0-9A-Fa-f]{6}$/.test(val) ? val.toUpperCase() : fallback;
  };
  const pickNum = (key: string, fallback: number, min: number, max: number): number => {
    const val = Number(obj[key]);
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, val));
  };

  return {
    shape: pickOpt("shape", DEFAULT_PARTS.shape),
    color: pickColor("color", DEFAULT_PARTS.color),
    color2: pickColor("color2", DEFAULT_PARTS.color2),
    accent: pickColor("accent", DEFAULT_PARTS.accent),
    pattern: pickOpt("pattern", DEFAULT_PARTS.pattern),
    eyes: pickOpt("eyes", DEFAULT_PARTS.eyes),
    mouth: pickOpt("mouth", DEFAULT_PARTS.mouth),
    cheeks: pickOpt("cheeks", DEFAULT_PARTS.cheeks),
    face: pickOpt("face", DEFAULT_PARTS.face),
    neck: pickOpt("neck", DEFAULT_PARTS.neck),
    fx: pickOpt("fx", DEFAULT_PARTS.fx),
    ears: pickOpt("ears", DEFAULT_PARTS.ears),
    top: pickOpt("top", DEFAULT_PARTS.top),
    wings: pickOpt("wings", DEFAULT_PARTS.wings),
    sticker: pickOpt("sticker", DEFAULT_PARTS.sticker),
    stkx: pickNum("stkx", DEFAULT_PARTS.stkx, 10, 110),
    stky: pickNum("stky", DEFAULT_PARTS.stky, 10, 110),
    stks: pickNum("stks", DEFAULT_PARTS.stks, 0.5, 2.0),
    stkr: pickNum("stkr", DEFAULT_PARTS.stkr, -180, 180),
  };
}

export function randomizeParts(): CharacterParts {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]!;
  const maybe = (cat: PartCategory, chance = 0.5): string =>
    Math.random() < chance ? pick(PART_OPTIONS[cat]) : "none";

  return {
    shape: pick(PART_OPTIONS.shape),
    color: pick(COLOR_SWATCHES).hex,
    color2: pick(COLOR_SWATCHES).hex,
    accent: pick(COLOR_SWATCHES).hex,
    pattern: maybe("pattern", 0.45),
    eyes: pick(PART_OPTIONS.eyes),
    mouth: pick(PART_OPTIONS.mouth),
    cheeks: pick(PART_OPTIONS.cheeks),
    face: maybe("face", 0.25),
    neck: maybe("neck", 0.5),
    fx: maybe("fx", 0.45),
    ears: maybe("ears", 0.5),
    top: maybe("top", 0.65),
    wings: maybe("wings", 0.3),
    sticker: maybe("sticker", 0.3),
    stkx: 90,
    stky: 46,
    stks: 1,
    stkr: 0,
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return { h: 263, s: 52, l: 80 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** Mood-driven live expression overrides so the user's customized character reacts naturally. */
export function applyMoodToParts(base: CharacterParts, mood: CharacterMood): CharacterParts {
  switch (mood) {
    case "urgent":
      return {
        ...base,
        eyes: "shiny",
        mouth: "o",
        fx: base.fx === "none" ? "sparkle" : base.fx,
      };
    case "pop":
      return {
        ...base,
        eyes: base.eyes === "sleepy" ? "shiny" : base.eyes,
        mouth: "o",
      };
    case "dnd":
      return {
        ...base,
        eyes: "sleepy",
        mouth: "flat",
        fx: "none",
      };
    case "waiting":
      return {
        ...base,
        eyes: "arc",
        mouth: "smile",
      };
    case "celebrate":
      return {
        ...base,
        eyes: "arc",
        mouth: "open",
        fx: "hearts",
      };
    case "idle":
    default:
      return base;
  }
}
