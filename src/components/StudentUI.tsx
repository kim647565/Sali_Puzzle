import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { Profile } from "../database";
import { colors, fonts } from "../theme";
import { puzzleText as t } from "./PuzzleScreen";

type Icon = ComponentProps<typeof Ionicons>["name"];
export function ToolButton({
  label,
  icon,
  onPress,
  paired = false,
  primary = false,
  disabled = false,
  selected,
  danger = false,
}: {
  label: string;
  icon?: Icon;
  onPress: () => void;
  paired?: boolean;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
  danger?: boolean;
}) {
  const [focused, set] = useState(false);
  const filled = primary || selected;
  const color = filled ? colors.white : danger ? colors.error : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      onFocus={() => set(true)}
      onBlur={() => set(false)}
      style={({ pressed }) => [
        ui.control,
        paired && ui.paired,
        selected !== undefined && ui.pill,
        filled && ui.filled,
        danger && ui.warning,
        focused && ui.focus,
        (pressed || disabled) && ui.dim,
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={color} />}
      <Text style={[t.label, ui.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}
export function Choices({
  items,
  value,
  choose,
}: {
  items: readonly string[];
  value: number;
  choose: (i: number) => void;
}) {
  return (
    <View style={ui.actions}>
      {items.map((label, i) => (
        <ToolButton key={label} label={label} selected={value === i} onPress={() => choose(i)} />
      ))}
    </View>
  );
}
export function StudentBanner({ student: p, children }: { student: Profile; children?: ReactNode }) {
  const { width, fontScale } = useWindowDimensions();
  const name = p.name || p.nickname;
  const line = [p.name && p.nickname, p.grade && "Baitang " + p.grade, p.section].filter(Boolean).join(" • ");
  return (
    <View style={ui.hero}>
      <View style={[ui.identity, (width - 36) / fontScale < 285 && ui.stacked]}>
        <View style={ui.initial}>
          <Text style={t.heading}>{name.trim().charAt(0).toUpperCase()}</Text>
        </View>
        <View style={ui.identityCopy}>
          <Text style={[t.heading, ui.white]}>{name}</Text>
          {!!line && <Text style={[t.body, ui.white]}>{line}</Text>}
          <Text style={ui.status}>{p.archived ? "Naka-archive" : "Aktibo"}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}
export function Figures({ items }: { items: [string, string | number][] }) {
  const { width, fontScale } = useWindowDimensions();
  const single = (width - 36) / fontScale < 320;
  return (
    <View style={ui.figures}>
      {items.map(([label, value]) => (
        <View key={label} style={[ui.figure, single && ui.single]}>
          <Text style={[t.heading, ui.white]}>
            {typeof value === "number" ? value.toLocaleString("fil-PH") : value}
          </Text>
          <Text style={ui.figureLabel}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
export function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={ui.detail}>
      <Text style={t.caption}>{label}</Text>
      <Text selectable style={[t.label, ui.detailValue]}>
        {value}
      </Text>
    </View>
  );
}
export function Fold({
  label,
  detail,
  children,
  icon = "book-outline",
}: {
  label: string;
  detail?: string;
  children: ReactNode;
  icon?: Icon;
}) {
  const [open, toggle] = useState(false),
    [focused, set] = useState(false);
  return (
    <View style={ui.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onFocus={() => set(true)}
        onBlur={() => set(false)}
        onPress={() => toggle(!open)}
        style={({ pressed }) => [ui.fold, focused && ui.focus, pressed && ui.dim]}
      >
        <Ionicons name={icon} size={21} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={t.label}>{label}</Text>
          {!!detail && <Text style={t.caption}>{detail}</Text>}
        </View>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.primary} />
      </Pressable>
      {open && children}
    </View>
  );
}
export const ui = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  paired: { flexGrow: 1, flexBasis: "46%", minWidth: 128, maxWidth: "100%" },
  control: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 11,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  pill: { flexGrow: 1, maxWidth: "100%", flexBasis: "auto", borderRadius: 24, minHeight: 44 },
  filled: { backgroundColor: colors.primary, borderColor: colors.primary },
  warning: { backgroundColor: colors.errorBackground, borderColor: colors.errorBackground },
  focus: { outlineWidth: 2, outlineOffset: 1, outlineColor: colors.primary },
  dim: { opacity: 0.55 },
  buttonText: { textAlign: "center", flexShrink: 1 },
  hero: { backgroundColor: colors.primary, borderRadius: 22, padding: 16, gap: 15 },
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  identityCopy: { flexShrink: 1, gap: 2 },
  stacked: { flexDirection: "column", alignItems: "flex-start" },
  initial: {
    backgroundColor: colors.leaf,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  status: { fontFamily: fonts.button, color: colors.leaf, fontSize: 13 },
  white: { color: colors.white },
  figures: {
    flexDirection: "row",
    flexWrap: "wrap",
    backgroundColor: colors.ink,
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  figure: { flexGrow: 1, flexBasis: "27%", alignItems: "center" },
  single: { flexBasis: "100%", flexDirection: "row", justifyContent: "space-between", gap: 5 },
  figureLabel: { fontSize: 13, color: colors.white, fontFamily: fonts.body, textAlign: "center", flexShrink: 1 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 17,
    padding: 14,
    borderColor: colors.line,
    borderWidth: 1,
    gap: 9,
  },
  detail: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 5,
    paddingVertical: 3,
  },
  detailValue: { flexShrink: 1, textAlign: "right" },
  fold: { flexDirection: "row", gap: 10, minHeight: 44, alignItems: "center" },
  group: { gap: 9 },
  note: { padding: 12, borderRadius: 14, backgroundColor: colors.leaf, gap: 4 },
});
