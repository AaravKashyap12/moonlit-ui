import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/** The built site on its own port: run `npm run build` first. All three browsers, unless BROWSERS=chromium. */
const all = process.env.BROWSERS !== "chromium";
/** GitHub's machines have no graphics card. Without this they draw the ink and the paper seal by hand, for half a minute a page. */
const CI = !!process.env.CI;

/** On a Mac, Firefox won't start unless its home folder has a Library in it, and it leaves its things there: it gets one of its own. */
const firefoxHome = () => {
  if (process.platform !== "darwin") return {};
  const home = join(tmpdir(), "moonlit-firefox");
  for (const dir of ["Application Support", "Caches"]) mkdirSync(join(home, "Library", dir), { recursive: true });
  return { env: { ...process.env, HOME: home, CFFIXED_USER_HOME: home } as Record<string, string> };
};

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 3 : 5,
  timeout: CI ? 90_000 : 30_000,
  expect: { timeout: CI ? 20_000 : 5_000 },
  reporter: CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://localhost:4342", trace: "retain-on-failure" },
  webServer: { command: "npx next start -p 4342", url: "http://localhost:4342", reuseExistingServer: !CI },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: CI ? { args: ["--disable-3d-apis"] } : {} } },
    ...(all
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"], launchOptions: CI ? { firefoxUserPrefs: { "webgl.disabled": true } } : firefoxHome() } },
          { name: "webkit", use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
});
