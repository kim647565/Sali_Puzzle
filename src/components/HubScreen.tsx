import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState, type ComponentProps, type PropsWithChildren } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { fonts } from "../theme";
import { puzzle } from "./PuzzleScreen";

const tabs = [
  { id: "home", label: "Simula", icon: "home", outline: "home-outline", route: "/home" },
  { id: "trail", label: "Mga Yugto", icon: "map", outline: "map-outline", route: "/levels" },
  { id: "records", label: "Mga Tala", icon: "stats-chart", outline: "stats-chart-outline", route: "/records" },
  { id: "settings", label: "Mga Ayos", icon: "settings", outline: "settings-outline", route: "/settings" },
] as const;

type HubTab = typeof tabs[number]["id"];

export function HubScreen({ active, children }: PropsWithChildren<{ active: HubTab }>) {
  const [focused, setFocused] = useState<HubTab>();

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.content}>{children}</View>
      </ScrollView>
      <SafeAreaView edges={["bottom"]} style={styles.footer}>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {tabs.map(({ id, label, icon, outline, route }) => {
            const selected = id === active;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => { if (!selected) router.navigate(route); }}
                onFocus={() => setFocused(id)}
                onBlur={() => setFocused(undefined)}
                style={({ pressed }) => [styles.tab, focused === id && styles.focused, pressed && styles.pressed]}
              >
                <View style={[styles.icon, selected && styles.selectedIcon]}>
                  <Ionicons name={selected ? icon : outline} size={21} color={selected ? puzzle.white : puzzle.grape} />
                </View>
                <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

export function HubLink({ icon, label, detail, tint = puzzle.lilac, onPress }: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  detail?: string;
  tint?: string;
  onPress: () => void;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.link, focused && styles.focused, pressed && styles.pressed]}
    >
      <View style={[styles.linkIcon, { backgroundColor: tint }]}><Ionicons name={icon} size={22} color={puzzle.ink} /></View>
      <View style={styles.linkCopy}>
        <Text style={styles.linkLabel}>{label}</Text>
        {detail && <Text style={styles.linkDetail}>{detail}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={puzzle.grape} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: puzzle.paper },
  scroll: { flexGrow: 1 },
  content: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 26, gap: 20 },
  footer: { backgroundColor: puzzle.white, borderTopColor: puzzle.lilac, borderTopWidth: 1 },
  tabs: { width: "100%", maxWidth: 560, alignSelf: "center", flexDirection: "row", paddingHorizontal: 8, paddingVertical: 5 },
  tab: { flex: 1, minHeight: 55, alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 3, borderWidth: 2, borderColor: "transparent", borderRadius: 14 },
  focused: { borderColor: puzzle.grape },
  pressed: { opacity: 0.72 },
  icon: { minWidth: 43, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  selectedIcon: { backgroundColor: puzzle.grape },
  label: { color: puzzle.ink, fontFamily: fonts.button, fontSize: 11, textAlign: "center" },
  selectedLabel: { color: puzzle.grape },
  link: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, paddingHorizontal: 4, borderWidth: 2, borderColor: "transparent", borderRadius: 10 },
  linkIcon: { width: 42, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  linkCopy: { flex: 1, gap: 1 },
  linkLabel: { color: puzzle.ink, fontFamily: fonts.button, fontSize: 15 },
  linkDetail: { color: puzzle.ink, fontFamily: fonts.body, fontSize: 13 },
});
