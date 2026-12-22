import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  use: { channel: "chrome", baseURL: "http://127.0.0.1:3198" },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3198",
    url: "http://127.0.0.1:3198",
  },
});
