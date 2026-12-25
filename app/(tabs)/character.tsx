import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { PpyokCharacter, PpyokSvg } from "@/components/bbok/PpyokCharacter";
import { PartTile } from "@/components/bbok/PartTile";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useBbok } from "@/lib/bbok-context";
import {
  CHARACTER_PRESETS,
  COLOR_SWATCHES,
  PART_NAMES,
  PART_OPTIONS,
  hexToHsl,
  hslToHex,
  randomizeParts,
  type CharacterMood,
  type CharacterParts,
  type CharacterPersonality,
  type PartCategory,
} from "@/shared/bbok-parts";
import { PERSONALITY_META, getCharacterDialogue } from "@/shared/bbok-engine";

type MainTab = "shape" | "face" | "head" | "decor" | "color" | "sticker";
type ColorTarget = "color" | "color2" | "accent";

const MAIN_TABS: { key: MainTab; label: string }[] = [
  { key: "shape", label: "모양" },
  { key: "face", label: "얼굴" },
  { key: "head", label: "머리" },
  { key: "decor", label: "꾸미기" },
  { key: "color", label: "색" },
  { key: "sticker", label: "스티커" },
];

const SUB_TABS: Record<Exclude<MainTab, "color" | "sticker">, { cat: PartCategory; label: string }[]> = {
  shape: [
    { cat: "shape", label: "몸 모양" },
    { cat: "pattern", label: "무늬" },
  ],
  face: [
    { cat: "eyes", label: "눈" },
    { cat: "mouth", label: "입" },
    { cat: "cheeks", label: "볼" },
    { cat: "face", label: "얼굴 꾸밈" },
  ],
  head: [
    { cat: "ears", label: "귀" },
    { cat: "top", label: "머리 위" },
  ],
  decor: [
    { cat: "neck", label: "목" },
    { cat: "wings", label: "날개" },
    { cat: "fx", label: "이펙트" },
  ],
};

const MOOD_LIST: { key: CharacterMood; label: string }[] = [
  { key: "idle", label: "평온" },
  { key: "pop", label: "뾱 등장" },
  { key: "urgent", label: "긴급" },
  { key: "waiting", label: "대기" },
  { key: "dnd", label: "방해금지" },
  { key: "celebrate", label: "완료" },
];

const HUE_STOPS = [0, 30, 60, 100, 145, 190, 225, 265, 300, 335];
const LIGHT_STOPS = [32, 45, 58, 70, 80, 90, 98];

export default function CharacterStudioScreen() {
  const colors = useColors();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { profile, stats, saveProfile, showToast } = useBbok();

  const [draftParts, setDraftParts] = useState<CharacterParts>(profile.parts);
  const [history, setHistory] = useState<CharacterParts[]>([]);
  const [draftName, setDraftName] = useState(profile.characterName);
  const [draftPersonality, setDraftPersonality] = useState<CharacterPersonality>(profile.personality);
  const [previewMood, setPreviewMood] = useState<CharacterMood>("idle");
  const [popTrigger, setPopTrigger] = useState(0);
  const [mainTab, setMainTab] = useState<MainTab>("face");
  const [subCat, setSubCat] = useState<PartCategory>("eyes");
  const [colorTarget, setColorTarget] = useState<ColorTarget>("color");
  const [saving, setSaving] = useState(false);

  // Sync draft when server profile first finishes loading
  useEffect(() => {
    setDraftParts(profile.parts);
    setDraftName(profile.characterName);
    setDraftPersonality(profile.personality);
  }, [profile.ownerKey, profile.characterName, profile.personality, profile.parts]);

  const applyParts = (next: CharacterParts) => {
    setHistory((h) => [...h.slice(-19), draftParts]);
    setDraftParts(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setDraftParts(prev);
  };

  const handleRandomize = () => {
    applyParts(randomizeParts());
    setPopTrigger((n) => n + 1);
  };

  const handleSelectMainTab = (tab: MainTab) => {
    setMainTab(tab);
    if (tab !== "color" && tab !== "sticker") {
      setSubCat(SUB_TABS[tab][0]!.cat);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveProfile({
        characterName: draftName.trim() || "뾱이",
        personality: draftPersonality,
        parts: draftParts,
      });
      setPopTrigger((n) => n + 1);
      showToast(`'${draftName.trim() || "뾱이"}' 캐릭터를 저장했어요!`);
    } finally {
      setSaving(false);
    }
  };

  const activeHex = draftParts[colorTarget];
  const activeHsl = hexToHsl(activeHex);
  const liveDialogue = getCharacterDialogue(
    draftPersonality,
    previewMood,
    draftName.trim() || "뾱이",
    stats,
  );

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Header matching editor.webp */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>CHARACTER STUDIO</Text>
            <Text style={[styles.pageTitle, { color: colors.foreground }]}>내 캐릭터</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleUndo}
              disabled={history.length === 0}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: history.length === 0 ? 0.4 : pressed ? 0.7 : 1,
                },
              ]}
              accessibilityLabel="되돌리기"
            >
              <IconSymbol name="arrow.uturn.backward" size={18} color={colors.foreground} />
            </Pressable>
            <Pressable
              onPress={handleRandomize}
              style={({ pressed }) => [
                styles.shuffleBtn,
                {
                  backgroundColor: isDark ? "#33284F" : "#EDE7FB",
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <IconSymbol name="shuffle" size={16} color={colors.primary} />
              <Text style={[styles.shuffleText, { color: colors.primary }]}>섞기</Text>
            </Pressable>
          </View>
        </View>

        {/* Live Character Stage */}
        <View
          style={[
            styles.stageCard,
            { backgroundColor: isDark ? "#2A223B" : "#EDE7FB" },
          ]}
        >
          <PpyokCharacter
            parts={draftParts}
            size={164}
            mood={previewMood}
            animateFloat
            popTrigger={popTrigger}
          />
          <View
            style={[
              styles.stageBubble,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.stageBubbleText, { color: colors.foreground }]}>
              “{liveDialogue}”
            </Text>
          </View>

          {/* Mood Expression Preview Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.moodRow}
          >
            {MOOD_LIST.map((m) => {
              const active = previewMood === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => {
                    setPreviewMood(m.key);
                    setPopTrigger((n) => n + 1);
                  }}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.moodChipText,
                      { color: active ? "#FFFFFF" : colors.foreground },
                    ]}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 6 Main Customization Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mainTabRow}
        >
          {MAIN_TABS.map((t) => {
            const active = mainTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => handleSelectMainTab(t.key)}
                style={[
                  styles.mainTabPill,
                  {
                    backgroundColor: active ? colors.foreground : colors.surface,
                    borderColor: active ? colors.foreground : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.mainTabText,
                    { color: active ? colors.surface : colors.foreground },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Tab Body */}
        <View
          style={[
            styles.editorCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {mainTab !== "color" && mainTab !== "sticker" && (
            <>
              <View style={styles.subTabRow}>
                {SUB_TABS[mainTab].map((st) => {
                  const active = subCat === st.cat;
                  return (
                    <Pressable
                      key={st.cat}
                      onPress={() => setSubCat(st.cat)}
                      style={[
                        styles.subTabBtn,
                        active && { borderBottomWidth: 2.5, borderBottomColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.subTabText,
                          {
                            color: active ? colors.primary : colors.muted,
                            fontWeight: active ? "800" : "600",
                          },
                        ]}
                      >
                        {st.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.tileGrid}>
                {PART_OPTIONS[subCat].map((opt) => (
                  <PartTile
                    key={opt}
                    parts={{ ...draftParts, [subCat]: opt }}
                    category={subCat}
                    label={PART_NAMES[subCat][opt] ?? opt}
                    selected={draftParts[subCat] === opt}
                    onPress={() => applyParts({ ...draftParts, [subCat]: opt })}
                  />
                ))}
              </View>
            </>
          )}

          {mainTab === "color" && (
            <View>
              <View style={styles.subTabRow}>
                {(
                  [
                    { key: "color", label: "몸" },
                    { key: "color2", label: "무늬" },
                    { key: "accent", label: "꾸밈" },
                  ] as const
                ).map((ct) => {
                  const active = colorTarget === ct.key;
                  return (
                    <Pressable
                      key={ct.key}
                      onPress={() => setColorTarget(ct.key)}
                      style={[
                        styles.subTabBtn,
                        active && { borderBottomWidth: 2.5, borderBottomColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.subTabText,
                          {
                            color: active ? colors.primary : colors.muted,
                            fontWeight: active ? "800" : "600",
                          },
                        ]}
                      >
                        {ct.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* 12 Swatch Circles */}
              <View style={styles.swatchGrid}>
                {COLOR_SWATCHES.map((sw) => {
                  const selected = activeHex.toUpperCase() === sw.hex.toUpperCase();
                  return (
                    <Pressable
                      key={sw.hex}
                      onPress={() => applyParts({ ...draftParts, [colorTarget]: sw.hex })}
                      style={[
                        styles.swatchCircle,
                        {
                          backgroundColor: sw.hex,
                          borderColor: selected ? colors.primary : colors.border,
                          borderWidth: selected ? 3 : 1.5,
                        },
                      ]}
                      accessibilityLabel={`${sw.name}${selected ? ", 선택됨" : ""}`}
                    >
                      {selected && (
                        <IconSymbol
                          name="checkmark"
                          size={18}
                          color={sw.hex === "#5A4D66" ? "#FFFFFF" : "#2B2433"}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Hue & Lightness Controls */}
              <View style={styles.customColorHeader}>
                <Text style={[styles.customColorTitle, { color: colors.foreground }]}>
                  직접 고르기
                </Text>
                <View style={styles.hexBadge}>
                  <View style={[styles.hexDot, { backgroundColor: activeHex }]} />
                  <Text style={[styles.hexText, { color: colors.muted }]}>{activeHex}</Text>
                </View>
              </View>

              <Text style={[styles.sliderLabel, { color: colors.muted }]}>
                색깔 ({activeHsl.h}°)
              </Text>
              <View style={styles.spectrumRow}>
                {HUE_STOPS.map((h) => {
                  const stopHex = hslToHex(h, Math.max(45, activeHsl.s), Math.min(82, Math.max(52, activeHsl.l)));
                  const near = Math.abs(activeHsl.h - h) < 18;
                  return (
                    <Pressable
                      key={h}
                      onPress={() =>
                        applyParts({
                          ...draftParts,
                          [colorTarget]: hslToHex(h, Math.max(45, activeHsl.s || 58), Math.min(85, Math.max(45, activeHsl.l || 76))),
                        })
                      }
                      style={[
                        styles.spectrumCell,
                        {
                          backgroundColor: stopHex,
                          borderColor: near ? colors.primary : "transparent",
                          borderWidth: near ? 2.5 : 0,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              <Text style={[styles.sliderLabel, { color: colors.muted }]}>
                밝기 ({activeHsl.l}%)
              </Text>
              <View style={styles.spectrumRow}>
                {LIGHT_STOPS.map((l) => {
                  const stopHex = hslToHex(activeHsl.h, Math.max(40, activeHsl.s || 55), l);
                  const near = Math.abs(activeHsl.l - l) < 8;
                  return (
                    <Pressable
                      key={l}
                      onPress={() =>
                        applyParts({
                          ...draftParts,
                          [colorTarget]: stopHex,
                        })
                      }
                      style={[
                        styles.spectrumCell,
                        {
                          backgroundColor: stopHex,
                          borderColor: near ? colors.primary : colors.border,
                          borderWidth: near ? 2.5 : 1,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          )}

          {mainTab === "sticker" && (
            <View>
              <View style={styles.tileGrid}>
                {PART_OPTIONS.sticker.map((opt) => (
                  <PartTile
                    key={opt}
                    parts={{ ...draftParts, sticker: opt }}
                    category="sticker"
                    label={PART_NAMES.sticker[opt] ?? opt}
                    selected={draftParts.sticker === opt}
                    onPress={() => applyParts({ ...draftParts, sticker: opt })}
                  />
                ))}
              </View>

              {draftParts.sticker !== "none" && (
                <View style={styles.stickerControls}>
                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.foreground }]}>
                      크기 ({draftParts.stks.toFixed(1)}배)
                    </Text>
                    <View style={styles.stepGroup}>
                      {[0.7, 1.0, 1.3, 1.6, 1.9].map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => applyParts({ ...draftParts, stks: s })}
                          style={[
                            styles.stepPill,
                            {
                              backgroundColor:
                                Math.abs(draftParts.stks - s) < 0.12
                                  ? colors.primary
                                  : colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "700",
                              color:
                                Math.abs(draftParts.stks - s) < 0.12
                                  ? "#FFFFFF"
                                  : colors.foreground,
                            }}
                          >
                            {s.toFixed(1)}x
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.foreground }]}>
                      기울기 ({Math.round(draftParts.stkr)}°)
                    </Text>
                    <View style={styles.stepGroup}>
                      {[-30, -12, 0, 12, 30].map((deg) => (
                        <Pressable
                          key={deg}
                          onPress={() => applyParts({ ...draftParts, stkr: deg })}
                          style={[
                            styles.stepPill,
                            {
                              backgroundColor:
                                Math.round(draftParts.stkr) === deg
                                  ? colors.primary
                                  : colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "700",
                              color:
                                Math.round(draftParts.stkr) === deg
                                  ? "#FFFFFF"
                                  : colors.foreground,
                            }}
                          >
                            {deg}°
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.foreground }]}>
                      스티커 위치
                    </Text>
                    <View style={styles.stepGroup}>
                      {[
                        { label: "왼쪽 위", x: 30, y: 42 },
                        { label: "오른쪽 위", x: 92, y: 44 },
                        { label: "이마", x: 60, y: 44 },
                        { label: "오른쪽 볼", x: 88, y: 78 },
                      ].map((pt) => (
                        <Pressable
                          key={pt.label}
                          onPress={() => applyParts({ ...draftParts, stkx: pt.x, stky: pt.y })}
                          style={[
                            styles.stepPill,
                            {
                              backgroundColor:
                                Math.abs(draftParts.stkx - pt.x) < 6 &&
                                Math.abs(draftParts.stky - pt.y) < 6
                                  ? colors.primary
                                  : colors.background,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: "700",
                              color:
                                Math.abs(draftParts.stkx - pt.x) < 6 &&
                                Math.abs(draftParts.stky - pt.y) < 6
                                  ? "#FFFFFF"
                                  : colors.foreground,
                            }}
                          >
                            {pt.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Character Name & Personality Tone */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>이름과 말투 성격</Text>
        <View
          style={[
            styles.editorCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: colors.muted }]}>캐릭터 이름</Text>
          <TextInput
            value={draftName}
            onChangeText={setDraftName}
            maxLength={20}
            placeholder="예: 뾱이, 새싹이"
            placeholderTextColor={colors.muted}
            style={[
              styles.nameInput,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
          />
          <Text style={[styles.fieldLabel, { color: colors.muted, marginTop: 12 }]}>
            알림 말투 (홈·오버레이 반응 대사 변경)
          </Text>
          <View style={styles.personalityGrid}>
            {(Object.keys(PERSONALITY_META) as CharacterPersonality[]).map((key) => {
              const active = draftPersonality === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    setDraftPersonality(key);
                    setPopTrigger((n) => n + 1);
                  }}
                  style={[
                    styles.personalityCard,
                    {
                      backgroundColor: active ? colors.primary + "16" : colors.background,
                      borderColor: active ? colors.primary : colors.border,
                      borderWidth: active ? 2 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.personalityTitle,
                      { color: active ? colors.primary : colors.foreground },
                    ]}
                  >
                    {PERSONALITY_META[key].label}
                  </Text>
                  <Text style={[styles.personalityDesc, { color: colors.muted }]}>
                    {PERSONALITY_META[key].desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Ready-Made Presets */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          바로 쓰는 프리셋 ({CHARACTER_PRESETS.length}종)
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {CHARACTER_PRESETS.map((preset) => (
            <Pressable
              key={preset.id}
              onPress={() => {
                applyParts(preset.parts);
                setDraftName(preset.name);
                if (preset.id === "tsundere-cat") setDraftPersonality("tsundere");
                else if (preset.id === "dreamy-poet") setDraftPersonality("poetic");
                setPopTrigger((n) => n + 1);
              }}
              style={({ pressed }) => [
                styles.presetCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <PpyokSvg parts={preset.parts} size={68} showShadow={false} />
              <Text style={[styles.presetName, { color: colors.foreground }]}>{preset.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Save Primary Button */}
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.primary,
              opacity: saving ? 0.6 : pressed ? 0.86 : 1,
            },
          ]}
        >
          <Text style={styles.saveBtnText}>
            {saving ? "저장하는 중..." : "이 모습으로 저장"}
          </Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 34,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: "900",
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  shuffleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 14,
  },
  shuffleText: {
    fontSize: 14,
    fontWeight: "800",
  },
  stageCard: {
    borderRadius: 28,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    marginBottom: 14,
  },
  stageBubble: {
    width: "100%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    marginTop: 6,
    marginBottom: 12,
  },
  stageBubbleText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    fontWeight: "600",
  },
  moodRow: {
    gap: 6,
  },
  moodChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  moodChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  mainTabRow: {
    gap: 8,
    paddingBottom: 12,
  },
  mainTabPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  mainTabText: {
    fontSize: 14,
    fontWeight: "800",
  },
  editorCard: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  subTabRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E9E2F2",
  },
  subTabBtn: {
    paddingBottom: 8,
  },
  subTabText: {
    fontSize: 14,
  },
  tileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    gap: 8,
  },
  swatchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  swatchCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  customColorHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  customColorTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  hexBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  hexDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#D8D0E4",
  },
  hexText: {
    fontSize: 12,
    fontWeight: "700",
  },
  sliderLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: 6,
  },
  spectrumRow: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 8,
  },
  spectrumCell: {
    flex: 1,
    height: 28,
    borderRadius: 8,
  },
  stickerControls: {
    marginTop: 8,
    gap: 12,
  },
  controlRow: {
    gap: 6,
  },
  controlLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  stepGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  stepPill: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  nameInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: "700",
  },
  personalityGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  personalityCard: {
    width: "48%",
    flexGrow: 1,
    borderRadius: 14,
    padding: 12,
  },
  personalityTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  personalityDesc: {
    fontSize: 11,
    marginTop: 3,
    lineHeight: 16,
  },
  presetRow: {
    gap: 10,
    paddingBottom: 18,
  },
  presetCard: {
    width: 96,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
  },
  presetName: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  saveBtn: {
    minHeight: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
});
