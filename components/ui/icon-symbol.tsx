// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { type ColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Partial<
  Record<Extract<SymbolViewProps["name"], string>, ComponentProps<typeof MaterialIcons>["name"]>
>;
export type IconSymbolName = keyof typeof MAPPING;
type MaterialIconColor = ComponentProps<typeof MaterialIcons>["color"];

const MAPPING = {
  "house.fill": "home",
  "tray.full.fill": "inbox",
  "sparkles": "auto-awesome",
  "face.smiling.fill": "face",
  "slider.horizontal.3": "tune",
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "plus": "add",
  "plus.circle.fill": "add-circle",
  "bell.fill": "notifications",
  "bell.slash.fill": "notifications-off",
  "clock.fill": "schedule",
  "checkmark.circle.fill": "check-circle",
  "lock.shield.fill": "security",
  "message.fill": "chat-bubble",
  "envelope.fill": "mail",
  "calendar": "event",
  "phone.fill": "phone",
  "shippingbox.fill": "local-shipping",
  "tag.fill": "local-offer",
  "ellipsis": "more-horiz",
  "arrow.uturn.backward": "undo",
  "shuffle": "shuffle",
  "trash.fill": "delete",
  "eye.fill": "visibility",
  "eye.slash.fill": "visibility-off",
  "xmark": "close",
  "play.tv.fill": "smart-display",
  "gamecontroller.fill": "sports-esports",
  "building.columns.fill": "account-balance",
  "magnifyingglass": "search",
  "moon.fill": "bedtime",
  "hand.draw.fill": "open-with",
  "checkmark": "check",
} satisfies IconMapping;

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return (
    <MaterialIcons
      color={color as MaterialIconColor}
      size={size}
      name={MAPPING[name]}
      style={style}
    />
  );
}
