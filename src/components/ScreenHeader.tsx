import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { puzzle, puzzleText } from "./PuzzleScreen";
import { surface } from "../theme";

export function ScreenHeader({ title, subtitle, back, backLabel = "Bumalik" }: {
  title: string;
  subtitle?: string;
  back: () => void;
  backLabel?: string;
}) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.header}>
    <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={back}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.back, focused && styles.focused, pressed && styles.pressed]}>
      <Ionicons name="arrow-back" size={21} color={puzzle.ink} />
    </Pressable>
    <View style={styles.copy}>
      <Text accessibilityRole="header" style={puzzleText.title}>{title}</Text>
      {subtitle && <Text style={puzzleText.caption}>{subtitle}</Text>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  header: { gap: 11 },
  back: { ...surface, width: 48, height: 47, alignItems: "center", justifyContent: "center", borderRadius: 13 },
  focused: { borderColor: puzzle.grape },
  pressed: { backgroundColor: puzzle.lilac },
  copy: { gap: 4, paddingBottom: 9, borderBottomWidth: 2, borderBottomColor: puzzle.lilac },
});
