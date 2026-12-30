import { PropsWithChildren, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, surface } from "../theme";

export function Screen({ children, scroll = true, background = colors.paper, footer }: PropsWithChildren<{
  scroll?: boolean;
  background?: string;
  footer?: ReactNode;
}>) {
  const content = <View style={[styles.content, !scroll && { flex: 1 }]}>{children}</View>;
  return <SafeAreaView style={[styles.safe, { backgroundColor: background }]}>
    {scroll ? <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>{content}</ScrollView> : content}
    {footer && <ScreenFooter>{footer}</ScreenFooter>}
  </SafeAreaView>;
}

export function ScreenFooter({ children }: PropsWithChildren) {
  return <View style={styles.footer}><View style={styles.footerContent}>{children}</View></View>;
}

export function Tile({ children, color = colors.white }: PropsWithChildren<{ color?: string }>) {
  return <View style={[styles.tile, { backgroundColor: color }]}>{children}</View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  scroll: { flexGrow: 1 },
  content: { flexGrow: 1, width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 18, paddingTop: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
  footer: { borderTopWidth: 2, borderTopColor: colors.line, backgroundColor: colors.white },
  footerContent: { width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 18, paddingVertical: spacing.sm },
  tile: { ...surface, padding: spacing.lg },
});
