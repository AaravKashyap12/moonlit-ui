import { defineConfig, devices } from "@playwright/test";

/** The built site on its own port: run `npm run build` first. All three browsers, unless BROWSERS=chromium. */
const all = process.env.BROWSERS !== "chromium";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : 5,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://localhost:4342", trace: "retain-on-failure" },
  webServer: { command: "npx next start -p 4342", url: "http://localhost:4342", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    ...(all
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "webkit", use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
});
