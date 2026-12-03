import { Platform } from "react-native";

export const colors = {
  ink: "#103637",
  paper: "#F4F8EB",
  primary: "#0D5354",
  teal: "#45A989",
  leaf: "#CEE398",
  amber: "#F6DB5E",
  error: "#8D3929",
  errorBackground: "#F8E3D8",
  white: "#FFFFFF",
  muted: "#456256",
  line: "#D7E3CA",
  edge: "#BACBAD",
  tealEdge: "#277C66",
  yellowEdge: "#C29A2D",
  leafEdge: "#94B367",
  locked: "#A4B691"
} as const;

export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 } as const;

export const fonts = { heading: "PoppinsBold", button: "PoppinsSemiBold", body: "NunitoRegular" } as const;
export const readingFont = Platform.select({ ios: "Georgia", default: "serif" });

export const surface = {
  backgroundColor: colors.white,
  borderColor: colors.line,
  borderBottomColor: colors.edge,
  borderWidth: 2,
  borderBottomWidth: 4,
  borderRadius: 18,
} as const;

export const fontAssets = {
  [fonts.heading]: require("../assets/fonts/Poppins-Bold.ttf"),
  [fonts.button]: require("../assets/fonts/Poppins-SemiBold.ttf"),
  [fonts.body]: require("../assets/fonts/Nunito.ttf"),
};

export const text = {
  title: { fontSize: 34, fontFamily: fonts.heading, letterSpacing: -1 },
  heading: { fontSize: 24, fontFamily: fonts.heading },
  subheading: { fontSize: 18, fontFamily: fonts.button },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fonts.body },
  small: { fontSize: 13, lineHeight: 18, fontFamily: fonts.body }
};

export const shadow = Platform.select({
  ios: { shadowColor: colors.ink, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
  android: { elevation: 3 }
});
