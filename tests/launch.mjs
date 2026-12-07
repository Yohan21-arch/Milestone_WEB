import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

// Opt-in fallback when Windows Edge exits during Playwright's pipe handshake.
// Only connect to the ephemeral debugging port of our own fresh profile.
export async function launch(channel) {
  if (channel !== "msedge" || !process.env.EDGE_PATH) {
    const browser = await chromium.launch({ channel, args: ["--enable-gpu"] });
    return { browser, close: () => browser.close() };
  }
  const base = path.resolve("test-results");
  await mkdir(base, { recursive: true });
  const profile = await mkdtemp(path.join(base, "edge-"));
  const child = spawn(
    process.env.EDGE_PATH,
    [
      "--headless",
      "--enable-gpu",
      "--disable-extensions",
      "--disable-breakpad",
      "--edge-skip-compat-layer-relaunch",
      "--do-not-de-elevate",
      "--disable-background-networking",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { windowsHide: true, stdio: "ignore" },
  );
  let launchError;
  child.on("error", (error) => {
    launchError = error;
  });
  async function clean() {
    if (child.pid && child.exitCode === null) child.kill();
    if (path.dirname(profile) === base)
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
  try {
    for (let i = 0; i < 150; i++) {
      if (launchError) throw launchError;
      const address = await readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => "");
      const [port, endpoint] = address.trim().split(/\r?\n/);
      if (port && endpoint) {
        const browser = await chromium.connectOverCDP(`ws://127.0.0.1:${port}${endpoint}`, {
          timeout: 30000,
        });
        return {
          browser,
          async close() {
            try {
              const session = await browser.newBrowserCDPSession().catch(() => null);
              await session?.send("Browser.close").catch(() => {});
              await browser.close();
              await sleep(800);
            } finally {
              await clean();
            }
          },
        };
      }
      await sleep(200);
    }
    throw Error("Edge did not publish a debugging port");
  } catch (error) {
    await clean();
    throw error;
  }
}
