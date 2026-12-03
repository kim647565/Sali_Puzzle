import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { Screen } from "../src/components/Screen";
import { ScreenHeader } from "../src/components/ScreenHeader";
import { dictionary } from "../src/data/dictionary";
import { readingFont } from "../src/theme";

const entries = [...dictionary].sort((a, b) => a.word.localeCompare(b.word, "fil-PH") || a.stanza - b.stanza);

export default function Dictionary() {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState("");
  const [focusedEntry, setFocusedEntry] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const search = query.trim().toLowerCase();
  const matches = entries.filter((entry) => entry.word.toLowerCase().includes(search));

  return <Screen background={puzzle.paper}>
    <ScreenHeader title="Diksyunaryo" subtitle="Florante at Laura"
      back={() => router.canGoBack() ? router.back() : router.replace("/talasalitaan")} />
    <View style={[styles.search, searchFocused && styles.focused]}>
      <Ionicons name="search-outline" size={21} color={puzzle.grape} />
      <TextInput accessibilityLabel="Maghanap ng salita" placeholder="Maghanap ng salita" style={styles.input}
        value={query} autoCapitalize="none" autoCorrect={false} onChangeText={setQuery}
        onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} />
      {query !== "" && <Pressable accessibilityRole="button" accessibilityLabel="Burahin ang hinahanap"
        style={styles.clear} onPress={() => setQuery("")}>
        <Ionicons name="close-circle-outline" size={22} color={puzzle.grape} />
      </Pressable>}
    </View>
    {search !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.caption}>
      {matches.length ? `${matches.length} nakitang tala` : "Walang nakitang salita. Subukang maglagay ng ilang titik."}
    </Text>}
    <View style={styles.list}>
      {matches.map(({ stanza, word, context, form, definition, synonym, antonym }, index) => {
        const key = `${stanza}:${word}`;
        const open = expanded === key;
        const initial = word[0].toUpperCase();
        const newLetter = !search && initial !== matches[index - 1]?.word[0].toUpperCase();
        const details = [
          { label: "Anyo / Baybay", value: form },
          { label: "Kahulugan batay sa teksto", value: context },
          { label: "Kahulugan batay sa depinisyon", value: definition },
          { label: "Kasingkahulugan", value: synonym },
          { label: "Kasalungat", value: antonym },
        ];
        return <View key={key}>
          {newLetter && <Text accessibilityRole="header" style={styles.initial}>{initial}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
            onFocus={() => setFocusedEntry(key)} onBlur={() => setFocusedEntry("")}
            style={({ pressed }) => [styles.row, open && styles.open, focusedEntry === key && styles.focused, pressed && styles.pressed]}
            onPress={() => setExpanded(open ? "" : key)}>
            <View style={styles.name}>
              <Text style={styles.word}>{word}</Text>
              <Text style={puzzleText.caption}>Saknong {stanza}</Text>
            </View>
            <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={puzzle.grape} />
          </Pressable>
          {open && <View style={styles.details}>
            {details.filter(({ value }) => value).map(({ label, value }) => (
              <View key={label}>
                <Text style={puzzleText.label}>{label}</Text>
                <Text style={puzzleText.body}>{value}</Text>
              </View>
            ))}
          </View>}
        </View>;
      })}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", minHeight: 52, gap: 8, backgroundColor: puzzle.white, paddingLeft: 12, paddingRight: 4, borderWidth: 2, borderColor: puzzle.lilac, borderRadius: 12 },
  focused: { borderColor: puzzle.grape },
  input: { ...puzzleText.body, flex: 1, minHeight: 48, paddingVertical: 8 },
  clear: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  list: { borderRadius: 14, backgroundColor: puzzle.white, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 61, paddingHorizontal: 12, paddingVertical: 7, gap: 10, borderWidth: 1, borderColor: "transparent", borderBottomColor: puzzle.lilac },
  open: { backgroundColor: puzzle.paper },
  pressed: { opacity: 0.72 },
  initial: { ...puzzleText.label, backgroundColor: puzzle.lilac, paddingHorizontal: 12, paddingVertical: 5 },
  word: { color: puzzle.ink, fontSize: 19, lineHeight: 25, fontFamily: readingFont },
  name: { flex: 1 },
  details: { padding: 12, gap: 10, backgroundColor: puzzle.paper, borderLeftWidth: 3, borderLeftColor: puzzle.grape },
});
