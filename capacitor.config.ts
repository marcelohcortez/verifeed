import type { CapacitorConfig } from "@capacitor/cli";

// The Android app wraps the built web app (dist/public). Once released, the app id cannot change
// without becoming a different app, so it is fixed here.
const config: CapacitorConfig = {
  appId: "se.marcelohcortez.verifeed",
  appName: "VeriFeed",
  webDir: "dist/public",
  server: { androidScheme: "https" },
};

export default config;
