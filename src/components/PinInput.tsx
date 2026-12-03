import { StyleSheet, TextInput } from "react-native";
import { puzzle, puzzleText } from "./PuzzleScreen";

export function PinInput({ label, value, onChange, onSubmit }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
}) {
  return <TextInput style={styles.input} accessibilityLabel={label} placeholder={label}
    value={value} onChangeText={(text) => onChange(text.replace(/[^0-9]/g, "").slice(0, 6))}
    secureTextEntry keyboardType="number-pad" maxLength={6} autoCorrect={false} onSubmitEditing={onSubmit} />;
}

const styles = StyleSheet.create({
  input: { ...puzzleText.body, backgroundColor: puzzle.paper, borderWidth: 2, borderColor: puzzle.lilac, borderRadius: 13, minHeight: 52, padding: 11 },
});
