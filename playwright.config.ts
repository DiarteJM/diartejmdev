import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:8788";

// Tests run against the exported files in out/, served by Cloudflare's local
// runtime. Run `npm run build` first.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run serve:out",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
