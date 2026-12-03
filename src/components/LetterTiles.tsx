import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "../theme";
import { puzzle } from "./PuzzleScreen";

export function LetterTiles({ word, square = false }: { word: string; square?: boolean }) {
  return (
    <View style={square ? styles.square : styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[...word].map((letter, index) => (
        <View key={index} style={[
          styles.tile, index === 1 && styles.raisedTile, index === 3 && styles.lastTile, square && styles.squareTile,
        ]}>
          <Text style={styles.letter} allowFontScaling={false}>{letter}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingTop: 8, paddingBottom: 12 },
  square: { width: 91, flexDirection: "row", flexWrap: "wrap", gap: 5, transform: [{ rotate: "7deg" }] },
  tile: { width: 43, height: 44, borderRadius: 9, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center", borderBottomWidth: 4, borderBottomColor: puzzle.ink, transform: [{ rotate: "-5deg" }] },
  raisedTile: { backgroundColor: puzzle.sunshine, transform: [{ translateY: -4 }, { rotate: "8deg" }] },
  lastTile: { backgroundColor: puzzle.mint, transform: [{ translateY: 3 }, { rotate: "7deg" }] },
  squareTile: { width: 43, height: 42, borderBottomWidth: 3, borderRadius: 7, transform: [] },
  letter: { color: puzzle.ink, fontFamily: fonts.heading, fontSize: 23 },
});
