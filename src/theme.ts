import { Platform } from "react-native";

export const colors = {
  ink: "#152A45",
  paper: "#F0F5FC",
  indigo: "#234B87",
  mint: "#D9EFE6",
  amber: "#FFD36B",
  coral: "#A12E40",
  white: "#FFFFFF",
  muted: "#50637C",
  line: "#D5E2F2",
  locked: "#AAB5C7"
} as const;

export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 } as const;

export const fonts = { heading: "PoppinsBold", button: "PoppinsSemiBold", body: "NunitoRegular" } as const;
export const readingFont = Platform.select({ ios: "Georgia", default: "serif" });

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
