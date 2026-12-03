import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { colors, fonts } from "../src/theme";
import { LetterTiles } from "../src/components/LetterTiles";
import { useAppStore } from "../src/store";
const splashReveal = FadeInDown.duration(290).reduceMotion(ReduceMotion.System);

export default function Splash() {
  const player = useAppStore((state) => state.player);
  const ready = useAppStore((state) => state.ready);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => router.replace(player ? "/home" : "/login"), 700);
    return () => clearTimeout(timer);
  }, [player, ready]);
  return <View style={styles.screen}>
    <Animated.View entering={splashReveal}><LetterTiles word="SALI" /></Animated.View>
    <Text style={styles.title}>Sali Puzzle</Text>
    <ActivityIndicator accessibilityLabel="Binubuksan ang Sali Puzzle" color={colors.leaf} style={styles.loader} />
  </View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  title: { color: colors.white, fontSize: 34, fontFamily: fonts.heading, marginTop: 10 },
  loader: { marginTop: 22 },
});
