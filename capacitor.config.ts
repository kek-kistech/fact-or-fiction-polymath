import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.kwasi.factorfiction.polymath",
  appName: "Polymath",
  webDir: "dist",
  backgroundColor: "#0b0f17",
  android: { allowMixedContent: false },
  ios: { contentInset: "never", backgroundColor: "#0b0f17" },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#0b0f17",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
    },
  },
};

export default config;
