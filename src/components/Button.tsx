import { useState, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, spacing } from "../theme";

export function Button({ children, onPress, variant = "primary", disabled = false }: PropsWithChildren<{ onPress: () => void; variant?: "primary" | "secondary" | "quiet"; disabled?: boolean }>) {
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.base, styles[variant], focused && styles.focused, pressed && styles.pressed, disabled && styles.disabled]}>
    <Text style={[styles.label, variant !== "primary" && styles.darkLabel, disabled && styles.disabledLabel]}>{children}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  base: { minHeight: 54, borderRadius: 15, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: 10, borderWidth: 2, borderBottomWidth: 5 },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary, borderBottomColor: colors.ink },
  secondary: { backgroundColor: colors.amber, borderColor: colors.amber, borderBottomColor: colors.yellowEdge },
  quiet: { backgroundColor: colors.white, borderColor: colors.line, borderBottomColor: colors.edge },
  label: { color: colors.white, fontSize: 16, lineHeight: 22, fontFamily: fonts.button, textAlign: "center" },
  darkLabel: { color: colors.ink },
  focused: { outlineColor: colors.ink, outlineWidth: 2, outlineOffset: 2 },
  pressed: { opacity: 0.85, transform: [{ translateY: 2 }] },
  disabled: { backgroundColor: colors.line, borderColor: colors.line, borderBottomColor: colors.edge },
  disabledLabel: { color: colors.muted },
});
