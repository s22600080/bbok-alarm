import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from "react-native-svg";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  SHAPE_GEO,
  applyMoodToParts,
  type CharacterMood,
  type CharacterParts,
} from "@/shared/bbok-parts";

interface PpyokCharacterProps {
  parts: CharacterParts;
  size?: number;
  mood?: CharacterMood;
  badgeCount?: number;
  showPopLines?: boolean;
  animateFloat?: boolean;
  popTrigger?: number;
  showShadow?: boolean;
}

function renderShape(shape: string, color: string) {
  switch (shape) {
    case "tall":
      return (
        <G>
          <Ellipse cx="60" cy="66" rx="34" ry="44" fill={color} />
          <Ellipse cx="45" cy="38" rx="8" ry="4.5" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="45, 38" />
        </G>
      );
    case "wide":
      return (
        <G>
          <Ellipse cx="60" cy="74" rx="50" ry="32" fill={color} />
          <Ellipse cx="38" cy="57" rx="9" ry="5" fill="#FFFFFF" opacity={0.5} rotation={-20} origin="38, 57" />
        </G>
      );
    case "square":
      return (
        <G>
          <Rect x="18" y="32" width="84" height="76" rx="30" fill={color} />
          <Ellipse cx="36" cy="50" rx="9" ry="5" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="36, 50" />
        </G>
      );
    case "drop":
      return (
        <G>
          <Path
            d="M60 16 C45 40 18 52 18 78 C18 98 36 108 60 108 C84 108 102 98 102 78 C102 52 75 40 60 16 Z"
            fill={color}
          />
          <Ellipse cx="46" cy="52" rx="7" ry="4" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="46, 52" />
        </G>
      );
    case "bean":
      return (
        <G>
          <Path
            d="M22 70 C22 40 50 30 66 34 C90 38 102 52 100 74 C98 98 80 108 58 108 C34 108 22 96 22 70 Z"
            fill={color}
          />
          <Ellipse cx="40" cy="52" rx="9" ry="5" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="40, 52" />
        </G>
      );
    case "tri":
      return (
        <G>
          <Path
            d="M60 22 C70 22 108 84 106 94 C104 104 90 108 60 108 C30 108 16 104 14 94 C12 84 50 22 60 22 Z"
            fill={color}
          />
          <Ellipse cx="54" cy="44" rx="5" ry="3" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="54, 44" />
        </G>
      );
    case "cloud":
      return (
        <G>
          <G fill={color}>
            <Circle cx="60" cy="54" r="26" />
            <Circle cx="34" cy="72" r="24" />
            <Circle cx="86" cy="72" r="24" />
            <Ellipse cx="60" cy="82" rx="40" ry="24" />
          </G>
          <Ellipse cx="44" cy="48" rx="9" ry="5" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="44, 48" />
        </G>
      );
    case "round":
    default:
      return (
        <G>
          <Ellipse cx="60" cy="68" rx="42" ry="38" fill={color} />
          <Ellipse cx="42" cy="47" rx="9" ry="5" fill="#FFFFFF" opacity={0.5} rotation={-25} origin="42, 47" />
        </G>
      );
  }
}

function renderPattern(pattern: string, color2: string) {
  switch (pattern) {
    case "belly":
      return <Ellipse cx="60" cy="98" rx="20" ry="9" fill={color2} opacity={0.95} />;
    case "star":
      return (
        <Polygon
          points="60.0,41.5 61.4,45.1 65.2,45.3 62.3,47.7 63.2,51.4 60.0,49.4 56.8,51.4 57.7,47.7 54.8,45.3 58.6,45.1"
          fill={color2}
        />
      );
    case "heart":
      return (
        <Path
          d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z"
          fill={color2}
          x={60}
          y={47}
        />
      );
    case "spots":
      return (
        <G>
          <Circle cx="38" cy="92" r="3.6" fill={color2} opacity={0.9} />
          <Circle cx="84" cy="90" r="3" fill={color2} opacity={0.9} />
          <Circle cx="60" cy="101" r="3.2" fill={color2} opacity={0.9} />
        </G>
      );
    default:
      return null;
  }
}

function renderSingleWing(wings: string) {
  switch (wings) {
    case "angel":
      return (
        <G>
          <Path
            d="M26 66 C8 68 -2 50 4 32 C14 38 20 44 26 52Z"
            fill="#FFFFFF"
            stroke="#E4DDF3"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M26 68 C14 72 6 66 5 58 C12 58 20 60 26 62Z"
            fill="#FFFFFF"
            stroke="#E4DDF3"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </G>
      );
    case "bat":
      return (
        <Path
          d="M26 66 L4 46 L10 58 L2 62 L10 66 L6 78 L26 72Z"
          fill="#4B3A66"
          stroke="#4B3A66"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    case "butterfly":
      return (
        <G>
          <Ellipse cx="12" cy="48" rx="11" ry="15" fill="#F7B6D2" rotation={-25} origin="12, 48" />
          <Ellipse cx="16" cy="72" rx="8" ry="11" fill="#BFE0F5" rotation={20} origin="16, 72" />
          <Circle cx="11" cy="46" r="3" fill="#FFFFFF" opacity={0.7} />
        </G>
      );
    default:
      return null;
  }
}

function renderEars(ears: string, color: string) {
  switch (ears) {
    case "cat":
      return (
        <G>
          <Path d="M34 46 L36 14 L58 34 Z" fill={color} />
          <Path d="M86 46 L84 14 L62 34 Z" fill={color} />
          <Path d="M39 38 L40 23 L51 33 Z" fill="#FFB7C5" opacity={0.85} />
          <Path d="M81 38 L80 23 L69 33 Z" fill="#FFB7C5" opacity={0.85} />
        </G>
      );
    case "bunny":
      return (
        <G>
          <Ellipse cx="44" cy="22" rx="8" ry="20" fill={color} rotation={-12} origin="44, 22" />
          <Ellipse cx="76" cy="22" rx="8" ry="20" fill={color} rotation={12} origin="76, 22" />
          <Ellipse cx="44" cy="24" rx="3.8" ry="13" fill="#FFB7C5" opacity={0.85} rotation={-12} origin="44, 24" />
          <Ellipse cx="76" cy="24" rx="3.8" ry="13" fill="#FFB7C5" opacity={0.85} rotation={12} origin="76, 24" />
        </G>
      );
    case "bear":
      return (
        <G>
          <Circle cx="36" cy="36" r="10.5" fill={color} />
          <Circle cx="84" cy="36" r="10.5" fill={color} />
          <Circle cx="36" cy="36" r="5" fill="#FFB7C5" opacity={0.85} />
          <Circle cx="84" cy="36" r="5" fill="#FFB7C5" opacity={0.85} />
        </G>
      );
    case "horn":
      return (
        <G>
          <Path d="M38 44 Q33 22 44 12 Q44 30 51 40Z" fill="#FFE3A3" />
          <Path d="M82 44 Q87 22 76 12 Q76 30 69 40Z" fill="#FFE3A3" />
        </G>
      );
    default:
      return null;
  }
}

function renderCheeks(cheeks: string) {
  switch (cheeks) {
    case "blush":
      return (
        <G>
          <Ellipse cx="38" cy="77" rx="7" ry="4.5" fill="#FF8A8A" opacity={0.38} />
          <Ellipse cx="82" cy="77" rx="7" ry="4.5" fill="#FF8A8A" opacity={0.38} />
        </G>
      );
    case "freckle":
      return (
        <G fill="#A9776A" opacity={0.8}>
          <Circle cx="34" cy="74" r="1.5" />
          <Circle cx="39" cy="77" r="1.5" />
          <Circle cx="44" cy="74" r="1.5" />
          <Circle cx="76" cy="74" r="1.5" />
          <Circle cx="81" cy="77" r="1.5" />
          <Circle cx="86" cy="74" r="1.5" />
        </G>
      );
    case "round":
      return (
        <G>
          <Circle cx="37" cy="77" r="6.5" fill="#FF6F7D" opacity={0.55} />
          <Circle cx="83" cy="77" r="6.5" fill="#FF6F7D" opacity={0.55} />
        </G>
      );
    default:
      return null;
  }
}

function renderEyes(eyes: string) {
  switch (eyes) {
    case "shiny":
      return (
        <G>
          <Circle cx="47" cy="64" r="6" fill="#473A51" />
          <Circle cx="48.8" cy="62" r="2" fill="#FFFFFF" />
          <Circle cx="45.4" cy="66.5" r="1" fill="#FFFFFF" />
          <Circle cx="73" cy="64" r="6" fill="#473A51" />
          <Circle cx="74.8" cy="62" r="2" fill="#FFFFFF" />
          <Circle cx="71.4" cy="66.5" r="1" fill="#FFFFFF" />
        </G>
      );
    case "round":
      return (
        <G>
          <Circle cx="47" cy="64" r="7.5" fill="#FFFFFF" stroke="#473A51" strokeWidth={2.4} />
          <Circle cx="48" cy="65" r="3.6" fill="#473A51" />
          <Circle cx="49" cy="63.6" r="1.1" fill="#FFFFFF" />
          <Circle cx="73" cy="64" r="7.5" fill="#FFFFFF" stroke="#473A51" strokeWidth={2.4} />
          <Circle cx="74" cy="65" r="3.6" fill="#473A51" />
          <Circle cx="75" cy="63.6" r="1.1" fill="#FFFFFF" />
        </G>
      );
    case "arc":
      return (
        <G fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M41 65 Q47 60 53 65" />
          <Path d="M67 65 Q73 60 79 65" />
        </G>
      );
    case "sleepy":
      return (
        <G fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M41 65 Q47 67.5 53 65" />
          <Path d="M67 65 Q73 67.5 79 65" />
        </G>
      );
    case "wink":
      return (
        <G>
          <Circle cx="47" cy="64" r="4.2" fill="#473A51" />
          <Path d="M67 65 Q73 59 79 65" fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" />
        </G>
      );
    case "star":
      return (
        <G fill="#F2B534">
          <Polygon points="47.0,57.0 48.8,61.6 53.7,61.8 49.9,64.9 51.1,69.7 47.0,67.0 42.9,69.7 44.1,64.9 40.3,61.8 45.2,61.6" />
          <Polygon points="73.0,57.0 74.8,61.6 79.7,61.8 75.9,64.9 77.1,69.7 73.0,67.0 68.9,69.7 70.1,64.9 66.3,61.8 71.2,61.6" />
        </G>
      );
    case "heart":
      return (
        <G fill="#E4577A">
          <G translateX={47} translateY={64} scale={1.2}>
            <Path d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z" />
          </G>
          <G translateX={73} translateY={64} scale={1.2}>
            <Path d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z" />
          </G>
        </G>
      );
    case "cat":
      return (
        <G>
          <Ellipse cx="47" cy="64" rx="5.6" ry="6.8" fill="#8FCB6A" />
          <Ellipse cx="47" cy="64" rx="1.4" ry="5.6" fill="#473A51" />
          <Ellipse cx="73" cy="64" rx="5.6" ry="6.8" fill="#8FCB6A" />
          <Ellipse cx="73" cy="64" rx="1.4" ry="5.6" fill="#473A51" />
        </G>
      );
    case "tear":
      return (
        <G>
          <Circle cx="47" cy="64" r="4.2" fill="#473A51" />
          <Circle cx="73" cy="64" r="4.2" fill="#473A51" />
          <Path d="M77 70 Q80.5 76 77 79 Q73.5 76 77 70Z" fill="#8EC5F0" />
        </G>
      );
    case "cross":
      return (
        <G fill="none" stroke="#473A51" strokeWidth={3.2} strokeLinecap="round">
          <Path d="M42.5 59.5 L51.5 68.5 M51.5 59.5 L42.5 68.5" />
          <Path d="M68.5 59.5 L77.5 68.5 M77.5 59.5 L68.5 68.5" />
        </G>
      );
    case "lash":
      return (
        <G>
          <Circle cx="47" cy="65" r="4.2" fill="#473A51" />
          <Circle cx="73" cy="65" r="4.2" fill="#473A51" />
          <Path
            d="M42 61 L38.5 58.5 M44.5 59.5 L43 56 M52 61 L55 58.5"
            fill="none"
            stroke="#473A51"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <Path
            d="M78 61 L81.5 58.5 M75.5 59.5 L77 56 M68 61 L65 58.5"
            fill="none"
            stroke="#473A51"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </G>
      );
    case "dizzy":
      return (
        <G fill="none" stroke="#473A51" strokeWidth={2.4} strokeLinecap="round">
          <Path d="M47 64 m0 -5.5 a5.5 5.5 0 1 1 -5.2 3.8 a3.4 3.4 0 1 1 3.5 3.2 a1.7 1.7 0 1 1 -1.3 -1.7" />
          <Path d="M73 64 m0 -5.5 a5.5 5.5 0 1 1 -5.2 3.8 a3.4 3.4 0 1 1 3.5 3.2 a1.7 1.7 0 1 1 -1.3 -1.7" />
        </G>
      );
    case "sparkle":
      return (
        <G>
          <Circle cx="47" cy="64" r="6.8" fill="#473A51" />
          <Path d="M49 59.5 Q49 62.2 51.7 62.2 Q49 62.2 49 64.9 Q49 62.2 46.3 62.2 Q49 62.2 49 59.5 Z" fill="#FFFFFF" />
          <Circle cx="44.8" cy="67" r="1.4" fill="#FFFFFF" opacity={0.9} />
          <Circle cx="73" cy="64" r="6.8" fill="#473A51" />
          <Path d="M75 59.5 Q75 62.2 77.7 62.2 Q75 62.2 75 64.9 Q75 62.2 72.3 62.2 Q75 62.2 75 59.5 Z" fill="#FFFFFF" />
          <Circle cx="70.8" cy="67" r="1.4" fill="#FFFFFF" opacity={0.9} />
        </G>
      );
    case "curious":
      return (
        <G>
          <Circle cx="47" cy="65" r="3.8" fill="#473A51" />
          <Circle cx="73" cy="64" r="5.6" fill="#473A51" />
          <Circle cx="74.6" cy="62.2" r="1.6" fill="#FFFFFF" />
          <Path d="M41.5 58 Q47 56.5 52 58.5" fill="none" stroke="#473A51" strokeWidth={2.4} strokeLinecap="round" />
          <Path d="M67 55.5 Q73 52 79.5 55.5" fill="none" stroke="#473A51" strokeWidth={2.4} strokeLinecap="round" />
        </G>
      );
    case "determined":
      return (
        <G>
          <Circle cx="47" cy="65" r="4.5" fill="#473A51" />
          <Circle cx="48.3" cy="63.6" r="1.3" fill="#FFFFFF" />
          <Circle cx="73" cy="65" r="4.5" fill="#473A51" />
          <Circle cx="74.3" cy="63.6" r="1.3" fill="#FFFFFF" />
          <Path d="M40.5 57.5 L53 60.5" fill="none" stroke="#473A51" strokeWidth={2.8} strokeLinecap="round" />
          <Path d="M79.5 57.5 L67 60.5" fill="none" stroke="#473A51" strokeWidth={2.8} strokeLinecap="round" />
        </G>
      );
    case "dot":
    default:
      return (
        <G fill="#473A51">
          <Circle cx="47" cy="64" r="4.2" />
          <Circle cx="73" cy="64" r="4.2" />
        </G>
      );
  }
}

function renderMouth(mouth: string) {
  switch (mouth) {
    case "cat":
      return (
        <Path
          d="M52 77 Q56 82 60 77 Q64 82 68 77"
          fill="none"
          stroke="#473A51"
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "open":
      return (
        <G>
          <Path d="M50 75 Q60 92 70 75 Z" fill="#473A51" />
          <Ellipse cx="60" cy="84" rx="5" ry="3" fill="#FF8A8A" />
        </G>
      );
    case "o":
      return <Ellipse cx="60" cy="79" rx="4.5" ry="5.5" fill="#473A51" />;
    case "flat":
      return <Path d="M54 79 H66" fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" />;
    case "tongue":
      return (
        <G>
          <Path d="M51 76 Q60 86 69 76" fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" />
          <Path d="M56.5 81.5 Q60 91 63.5 81.5 Z" fill="#FF8A8A" />
        </G>
      );
    case "grin":
      return (
        <G>
          <Path d="M49 74 Q60 90 71 74 Z" fill="#FFFFFF" stroke="#473A51" strokeWidth={3} strokeLinejoin="round" />
          <Path d="M60 77 V84" fill="none" stroke="#473A51" strokeWidth={2} strokeLinecap="round" />
        </G>
      );
    case "sad":
      return (
        <Path d="M52 82 Q60 74 68 82" fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" />
      );
    case "yawn":
      return (
        <G>
          <Ellipse cx="60" cy="80.5" rx="6.2" ry="7.6" fill="#473A51" />
          <Ellipse cx="60" cy="84.5" rx="4.2" ry="2.6" fill="#FF8A8A" />
        </G>
      );
    case "whistle":
      return (
        <G>
          <Circle cx="62" cy="79.5" r="3.8" fill="none" stroke="#473A51" strokeWidth={3} />
          <Path d="M68.5 75.5 Q71 73.5 73 75.5" fill="none" stroke="#473A51" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
        </G>
      );
    case "smirk":
      return (
        <Path d="M52 80 Q61 82 69 75.5" fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" />
      );
    case "wavy":
      return (
        <Path
          d="M50 79 Q53.5 76 57 79 T64 79 T70 79"
          fill="none"
          stroke="#473A51"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "smile":
    default:
      return (
        <Path d="M51 76 Q60 86 69 76" fill="none" stroke="#473A51" strokeWidth={3.4} strokeLinecap="round" />
      );
  }
}

function renderFace(face: string) {
  switch (face) {
    case "round":
      return (
        <G>
          <Circle cx="47" cy="64" r="9.5" fill="#FFFFFF" fillOpacity={0.18} stroke="#473A51" strokeWidth={2.6} />
          <Circle cx="73" cy="64" r="9.5" fill="#FFFFFF" fillOpacity={0.18} stroke="#473A51" strokeWidth={2.6} />
          <Path d="M56.5 63 Q60 60 63.5 63" fill="none" stroke="#473A51" strokeWidth={2.4} strokeLinecap="round" />
        </G>
      );
    case "sun":
      return (
        <G>
          <Path d="M37 57 H57 V66 Q57 73 50 73 H44 Q37 73 37 66Z" fill="#2B2433" />
          <Path d="M63 57 H83 V66 Q83 73 76 73 H70 Q63 73 63 66Z" fill="#2B2433" />
          <Path d="M57 59 H63" stroke="#2B2433" strokeWidth={3} />
          <Path d="M41 60 L46 60" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />
          <Path d="M67 60 L72 60" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />
        </G>
      );
    case "heart":
      return (
        <G>
          <Path
            d="M47 74 C36 66 37 55 43 55 C45.5 55 47 57 47 58.5 C47 57 48.5 55 51 55 C57 55 58 66 47 74Z"
            fill="#FF6F91"
            opacity={0.92}
          />
          <Path
            d="M73 74 C62 66 63 55 69 55 C71.5 55 73 57 73 58.5 C73 57 74.5 55 77 55 C83 55 84 66 73 74Z"
            fill="#FF6F91"
            opacity={0.92}
          />
          <Path d="M55 60 Q60 57 65 60" fill="none" stroke="#FF6F91" strokeWidth={2.4} strokeLinecap="round" />
        </G>
      );
    case "patch":
      return (
        <G>
          <Path d="M30 56 L90 72" fill="none" stroke="#2B2433" strokeWidth={2.4} strokeLinecap="round" />
          <Ellipse cx="73" cy="65" rx="9" ry="8" fill="#2B2433" />
        </G>
      );
    case "mustache":
      return (
        <Path d="M45 73 Q53 67 60 72 Q67 67 75 73 Q67 77.5 60 74.5 Q53 77.5 45 73Z" fill="#5A3F3F" />
      );
    case "mask":
      return (
        <G>
          <Path d="M35 71 Q60 64 85 71 L83 90 Q60 99 37 90Z" fill="#FFFFFF" stroke="#DCD4EA" strokeWidth={2} />
          <Path d="M42 78 H78 M44 85 H76" stroke="#E4DDF3" strokeWidth={2} strokeLinecap="round" />
        </G>
      );
    default:
      return null;
  }
}

function renderTop(top: string, color: string, accent: string) {
  switch (top) {
    case "dot":
      return <Circle cx="60" cy="22" r="7" fill={color} />;
    case "sprout":
      return (
        <G>
          <Path d="M60 32 Q60 22 60 16" stroke="#6FA05C" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Ellipse cx="52" cy="14" rx="8.5" ry="4.5" fill="#8DBB7A" rotation={-28} origin="52, 14" />
          <Ellipse cx="68" cy="11" rx="8.5" ry="4.5" fill="#8DBB7A" rotation={28} origin="68, 11" />
        </G>
      );
    case "halo":
      return <Ellipse cx="60" cy="16" rx="15" ry="5" fill="none" stroke="#F2C94C" strokeWidth={4} />;
    case "crown":
      return (
        <G>
          <Path
            d="M44 33 L45 14 L53 24 L60 10 L67 24 L75 14 L76 33 Z"
            fill="#F2C94C"
            stroke="#D9A21B"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <Circle cx="60" cy="10" r="2.6" fill="#E4577A" />
          <Rect x="44" y="28" width="32" height="5" fill="#D9A21B" opacity={0.5} />
        </G>
      );
    case "party":
      return (
        <G>
          <Path d="M47 33 L60 2 L73 33 Z" fill={accent} />
          <Path d="M52 22 L68 22 M55 14 L65 14" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
          <Circle cx="60" cy="3" r="4.5" fill="#FFE08A" />
        </G>
      );
    case "bow":
      return (
        <G>
          <Path d="M60 25 L43 16 L43 34 Z" fill={accent} />
          <Path d="M60 25 L77 16 L77 34 Z" fill={accent} />
          <Circle cx="60" cy="25" r="5" fill={accent} />
          <Circle cx="60" cy="25" r="5" fill="#000000" opacity={0.12} />
        </G>
      );
    case "flower":
      return (
        <G>
          <Circle cx="60" cy="11.5" r="5.6" fill="#FF9EB5" />
          <Circle cx="67.1" cy="16.7" r="5.6" fill="#FF9EB5" />
          <Circle cx="64.4" cy="25.1" r="5.6" fill="#FF9EB5" />
          <Circle cx="55.6" cy="25.1" r="5.6" fill="#FF9EB5" />
          <Circle cx="52.9" cy="16.7" r="5.6" fill="#FF9EB5" />
          <Circle cx="60" cy="19" r="4.3" fill="#FFD25E" />
        </G>
      );
    case "beanie":
      return (
        <G>
          <Path d="M38 37 Q38 12 60 12 Q82 12 82 37 Q60 31 38 37Z" fill={accent} />
          <Path d="M38 33 Q60 27 82 33 L82 38 Q60 32 38 38Z" fill="#FFFFFF" opacity={0.4} />
          <Circle cx="60" cy="10" r="5.5" fill="#FFFFFF" />
        </G>
      );
    case "starant":
      return (
        <G>
          <Path d="M60 32 L60 16" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
          <Polygon
            points="60.0,1.0 62.4,6.8 68.6,7.2 63.8,11.2 65.3,17.3 60.0,14.0 54.7,17.3 56.2,11.2 51.4,7.2 57.6,6.8"
            fill="#F7C948"
          />
        </G>
      );
    case "heartant":
      return (
        <G>
          <Path d="M60 32 L60 16" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
          <G translateX={60} translateY={9} scale={1.5}>
            <Path
              d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z"
              fill="#FF6F91"
            />
          </G>
        </G>
      );
    case "cap":
      return (
        <G>
          <Path d="M40 35 Q42 13 62 13 Q80 13 82 35 Z" fill={accent} />
          <Path d="M66 31 Q90 28 99 35 Q80 39 66 37Z" fill={accent} />
          <Path d="M66 31 Q90 28 99 35 Q80 39 66 37Z" fill="#000000" opacity={0.12} />
          <Circle cx="62" cy="13" r="3" fill="#FFFFFF" opacity={0.7} />
        </G>
      );
    default:
      return null;
  }
}

function renderNeck(neck: string, accent: string) {
  switch (neck) {
    case "scarf":
      return (
        <G>
          <Path d="M27 88 Q60 100 93 88 L93 97 Q60 109 27 97 Z" fill={accent} />
          <Path d="M72 99 L81 99 L85 114 L75 115 Z" fill={accent} />
          <Path d="M72 99 L81 99 L85 114 L75 115 Z" fill="#000000" opacity={0.12} />
        </G>
      );
    case "bowtie":
      return (
        <G>
          <Path d="M60 95 L43 86 L43 104 Z" fill={accent} />
          <Path d="M60 95 L77 86 L77 104 Z" fill={accent} />
          <Circle cx="60" cy="95" r="4.6" fill={accent} />
          <Circle cx="60" cy="95" r="4.6" fill="#000000" opacity={0.15} />
        </G>
      );
    case "bell":
      return (
        <G>
          <Path d="M30 89 Q60 101 90 89 L90 95 Q60 107 30 95Z" fill={accent} />
          <Circle cx="60" cy="104" r="6.5" fill="#F2C94C" stroke="#D9A21B" strokeWidth={1.5} />
          <Path d="M54.5 104 H65.5" stroke="#D9A21B" strokeWidth={1.6} strokeLinecap="round" />
        </G>
      );
    case "pearls":
      return (
        <G fill="#FFFFFF" stroke="#E0D8EE" strokeWidth={1}>
          <Circle cx="37.5" cy="95.2" r="3.2" />
          <Circle cx="45.0" cy="99.0" r="3.2" />
          <Circle cx="52.5" cy="101.2" r="3.2" />
          <Circle cx="60.0" cy="102.0" r="3.2" />
          <Circle cx="67.5" cy="101.2" r="3.2" />
          <Circle cx="75.0" cy="99.0" r="3.2" />
          <Circle cx="82.5" cy="95.2" r="3.2" />
        </G>
      );
    case "tie":
      return (
        <G>
          <Path d="M54 90 L66 90 L63 95 L54 90Z" fill={accent} />
          <Path d="M56 94 L64 94 L67 106 L60 110 L53 106 Z" fill={accent} />
          <Path d="M56 94 L64 94 L67 106 L60 110 L53 106 Z" fill="#000000" opacity={0.12} />
        </G>
      );
    case "ribbon":
      return (
        <G>
          <Path d="M30 90 Q60 102 90 90 L90 95 Q60 107 30 95Z" fill={accent} />
          <Path d="M60 100 L48 112 L54 114 L60 108 L66 114 L72 112 Z" fill={accent} />
          <Path d="M60 100 L48 112 L54 114 L60 108 L66 114 L72 112 Z" fill="#000000" opacity={0.12} />
        </G>
      );
    default:
      return null;
  }
}

function renderFx(fx: string) {
  switch (fx) {
    case "sparkle":
      return (
        <G fill="#F2C94C">
          <Path d="M12 19 Q12 26 19 26 Q12 26 12 33 Q12 26 5 26 Q12 26 12 19 Z" />
          <Path d="M108 32.5 Q108 38 113.5 38 Q108 38 108 43.5 Q108 38 102.5 38 Q108 38 108 32.5 Z" />
          <Path d="M104 91.5 Q104 98 110.5 98 Q104 98 104 104.5 Q104 98 97.5 98 Q104 98 104 91.5 Z" />
          <Path d="M14 87.5 Q14 92 18.5 92 Q14 92 14 96.5 Q14 92 9.5 92 Q14 92 14 87.5 Z" />
        </G>
      );
    case "hearts":
      return (
        <G fill="#FF8FAB">
          <G translateX={12} translateY={30} scale={1.4}>
            <Path d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z" />
          </G>
          <G translateX={108} translateY={26} scale={1.1}>
            <Path d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z" />
          </G>
          <G translateX={106} translateY={98} scale={1.5}>
            <Path d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z" />
          </G>
          <G translateX={12} translateY={96} scale={1.0}>
            <Path d="M0 5 C-8 -1 -5 -7 -2.5 -6.5 C-1 -6.2 0 -5 0 -4 C0 -5 1 -6.2 2.5 -6.5 C5 -7 8 -1 0 5Z" />
          </G>
        </G>
      );
    case "notes":
      return (
        <G fill="#8F7BB8" stroke="#8F7BB8" strokeWidth={2.2} strokeLinecap="round">
          <Circle cx="10" cy="38" r="3.6" stroke="none" />
          <Path d="M13.6 38 V22 Q21 24 20 29" fill="none" />
          <Circle cx="104" cy="96" r="3.2" stroke="none" />
          <Path d="M107.2 96 V82 Q113 84 112 88" fill="none" />
        </G>
      );
    case "bubbles":
      return (
        <G fill="none" stroke="#A9CBE8" strokeWidth={2.4}>
          <Circle cx="12" cy="34" r="6" />
          <Circle cx="106" cy="28" r="4" />
          <Circle cx="108" cy="90" r="7" />
          <Circle cx="14" cy="96" r="3.5" />
        </G>
      );
    case "snow":
      return (
        <G stroke="#9FCBEA" strokeWidth={2.4} strokeLinecap="round">
          <Path d="M12 26 V38 M6 32 H18 M8 28 L16 36 M16 28 L8 36" />
          <Path d="M106 40 V50 M101 45 H111" />
          <Path d="M104 92 V104 M98 98 H110 M100 94 L108 102 M108 94 L100 102" />
        </G>
      );
    default:
      return null;
  }
}

function renderSticker(sticker: string) {
  switch (sticker) {
    case "star":
      return (
        <Polygon
          points="0.0,-12.0 2.9,-4.0 11.4,-3.7 4.8,1.5 7.1,9.7 0.0,5.0 -7.1,9.7 -4.8,1.5 -11.4,-3.7 -2.9,-4.0"
          fill="#F7D154"
          stroke="#D9A21B"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      );
    case "heart":
      return (
        <Path
          d="M0 11 C-15 1 -11 -11 -4.5 -10 C-2 -9.5 0 -7 0 -5.5 C0 -7 2 -9.5 4.5 -10 C11 -11 15 1 0 11Z"
          fill="#FF6F91"
          stroke="#E4476F"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      );
    case "bolt":
      return (
        <Path
          d="M3 -13 L-8 2 H-1 L-4 13 L9 -3 H2Z"
          fill="#F7D154"
          stroke="#D9A21B"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      );
    case "flower":
      return (
        <G>
          <Circle cx="0" cy="-6.5" r="5" fill="#FFFFFF" stroke="#E4DDF3" strokeWidth={1.2} />
          <Circle cx="6.2" cy="-2.0" r="5" fill="#FFFFFF" stroke="#E4DDF3" strokeWidth={1.2} />
          <Circle cx="3.8" cy="5.3" r="5" fill="#FFFFFF" stroke="#E4DDF3" strokeWidth={1.2} />
          <Circle cx="-3.8" cy="5.3" r="5" fill="#FFFFFF" stroke="#E4DDF3" strokeWidth={1.2} />
          <Circle cx="-6.2" cy="-2.0" r="5" fill="#FFFFFF" stroke="#E4DDF3" strokeWidth={1.2} />
          <Circle cx="0" cy="0" r="4" fill="#F7D154" />
        </G>
      );
    case "moon":
      return (
        <Path
          d="M4 -12 A12 12 0 1 0 4 12 A9 9 0 1 1 4 -12Z"
          fill="#F7D154"
          stroke="#D9A21B"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      );
    case "plaster":
      return (
        <G rotation={-30}>
          <Rect x="-12" y="-5" width="24" height="10" rx="5" fill="#F3C9A3" stroke="#D9A57C" strokeWidth={1.2} />
          <Rect x="-4" y="-5" width="8" height="10" fill="#E6B48A" />
          <Circle cx="-8" cy="0" r="0.9" fill="#D9A57C" />
          <Circle cx="8" cy="0" r="0.9" fill="#D9A57C" />
        </G>
      );
    default:
      return null;
  }
}

export function PpyokSvg({
  parts,
  size = 120,
  mood = "idle",
  showPopLines = false,
  showShadow = true,
  viewBox = "-4 -6 128 128",
}: {
  parts: CharacterParts;
  size?: number;
  mood?: CharacterMood;
  showPopLines?: boolean;
  showShadow?: boolean;
  viewBox?: string;
}) {
  const p = applyMoodToParts(parts, mood);
  const g = SHAPE_GEO[p.shape] ?? SHAPE_GEO.round!;

  return (
    <Svg width={size} height={size} viewBox={viewBox}>
      {showShadow && <Ellipse cx="60" cy="113" rx="28" ry="5" fill="#6E4FD0" opacity={0.14} />}
      {showPopLines && (
        <G stroke="#362C42" strokeWidth={3.2} strokeLinecap="round">
          <Path d="M18 32 L10 24" />
          <Path d="M14 48 L4 48" />
          <Path d="M102 32 L110 24" />
          <Path d="M106 48 L116 48" />
        </G>
      )}
      {/* Wings behind body */}
      {p.wings !== "none" && (
        <G>
          <G translateX={g[5]}>{renderSingleWing(p.wings)}</G>
          <G translateX={120 - g[5]} scaleX={-1}>
            {renderSingleWing(p.wings)}
          </G>
        </G>
      )}
      {/* Ears */}
      {p.ears !== "none" && (
        <G translateX={60 * (1 - g[2])} translateY={g[1]} scaleX={g[2]}>
          {renderEars(p.ears, p.color)}
        </G>
      )}
      {/* Body shape & pattern */}
      {renderShape(p.shape, p.color)}
      {p.pattern !== "none" && renderPattern(p.pattern, p.color2)}
      {/* Face features */}
      {p.cheeks !== "none" && renderCheeks(p.cheeks)}
      {renderEyes(p.eyes)}
      {renderMouth(p.mouth)}
      {p.face !== "none" && renderFace(p.face)}
      {/* Neck */}
      {p.neck !== "none" && (
        <G translateX={60 * (1 - g[4])} translateY={g[3]} scaleX={g[4]}>
          {renderNeck(p.neck, p.accent)}
        </G>
      )}
      {/* Top */}
      {p.top !== "none" && <G translateY={g[0] - 30}>{renderTop(p.top, p.color, p.accent)}</G>}
      {/* FX */}
      {p.fx !== "none" && renderFx(p.fx)}
      {/* Sticker */}
      {p.sticker !== "none" && (
        <G translateX={p.stkx} translateY={p.stky} rotation={p.stkr} scale={p.stks}>
          {renderSticker(p.sticker)}
        </G>
      )}
    </Svg>
  );
}

export function PpyokCharacter({
  parts,
  size = 120,
  mood = "idle",
  badgeCount = 0,
  showPopLines = false,
  animateFloat = true,
  popTrigger = 0,
  showShadow = true,
}: PpyokCharacterProps) {
  const scale = useSharedValue(1);
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (popTrigger > 0) {
      scale.value = 0.45;
      scale.value = withSpring(1, { damping: 9, stiffness: 210, mass: 0.7 });
    }
  }, [popTrigger, scale]);

  useEffect(() => {
    if (animateFloat && mood !== "dnd") {
      floatY.value = withRepeat(
        withSequence(withTiming(-4, { duration: 1500 }), withTiming(0, { duration: 1500 })),
        -1,
        true,
      );
    } else {
      floatY.value = withTiming(0, { duration: 300 });
    }
  }, [animateFloat, mood, floatY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: scale.value }],
  }));

  const badgeSize = Math.max(22, Math.round(size * 0.24));

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View style={animatedStyle}>
        <PpyokSvg
          parts={parts}
          size={size}
          mood={mood}
          showPopLines={showPopLines || mood === "pop" || mood === "urgent"}
          showShadow={showShadow}
        />
      </Animated.View>
      {badgeCount > 0 && (
        <View
          style={[
            styles.badge,
            {
              minWidth: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              right: Math.round(size * 0.04),
              top: Math.round(size * 0.04),
            },
          ]}
        >
          <Text style={[styles.badgeText, { fontSize: Math.max(11, Math.round(badgeSize * 0.5)) }]}>
            {badgeCount > 99 ? "99+" : String(badgeCount)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badge: {
    position: "absolute",
    backgroundColor: "#C93B2B",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  badgeText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});
