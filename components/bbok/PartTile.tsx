import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PpyokSvg } from "@/components/bbok/PpyokCharacter";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import type { CharacterParts, PartCategory } from "@/shared/bbok-parts";

interface PartTileProps {
  parts: CharacterParts;
  category: PartCategory;
  label: string;
  selected: boolean;
  onPress: () => void;
}

function getCropViewBox(cat: PartCategory): string {
  switch (cat) {
    case "eyes":
    case "mouth":
    case "cheeks":
    case "face":
      return "24 38 72 72";
    case "ears":
    case "top":
      return "14 -4 92 92";
    case "neck":
      return "16 48 88 88";
    case "sticker":
      return "48 16 74 74";
    default:
      return "-4 -4 128 128";
  }
}

export function PartTile({ parts, category, label, selected, onPress }: PartTileProps) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrapper,
        { opacity: pressed ? 0.78 : 1 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${label}${selected ? ", 선택됨" : ""}`}
    >
      <View
        style={[
          styles.tile,
          {
            backgroundColor: colors.surface,
            borderColor: selected ? colors.primary : colors.border,
            borderWidth: selected ? 2.5 : 1,
          },
        ]}
      >
        <PpyokSvg
          parts={parts}
          size={64}
          showShadow={false}
          viewBox={getCropViewBox(category)}
        />
        {selected && (
          <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
            <IconSymbol name="checkmark" size={12} color="#FFFFFF" />
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: selected ? colors.primary : colors.muted,
            fontWeight: selected ? "700" : "500",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "23%",
    alignItems: "center",
    marginBottom: 12,
  },
  tile: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  checkBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    marginTop: 5,
    fontSize: 12,
    textAlign: "center",
  },
});
