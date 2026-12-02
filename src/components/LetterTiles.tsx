import { StyleSheet, Text, View } from "react-native";
import { fonts } from "../theme";
import { puzzle } from "./PuzzleScreen";

export function LetterTiles({ word }: { word: string }) {
  return (
    <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[...word].map((letter, index) => (
        <View key={index} style={[styles.tile, index === 1 && styles.raisedTile, index === 3 && styles.lastTile]}>
          <Text style={styles.letter} allowFontScaling={false}>{letter}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingTop: 8, paddingBottom: 12 },
  tile: { width: 43, height: 44, borderRadius: 9, backgroundColor: puzzle.lilac, alignItems: "center", justifyContent: "center", borderBottomWidth: 4, borderBottomColor: puzzle.ink, transform: [{ rotate: "-5deg" }] },
  raisedTile: { backgroundColor: puzzle.sunshine, transform: [{ translateY: -4 }, { rotate: "8deg" }] },
  lastTile: { backgroundColor: puzzle.mint, transform: [{ translateY: 3 }, { rotate: "7deg" }] },
  letter: { color: puzzle.ink, fontFamily: fonts.heading, fontSize: 23 },
});
