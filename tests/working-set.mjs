import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";

// Keep one shell alive to avoid launching a new process on each memory sample.
// Query only renderer PIDs returned by this isolated browser instance.
export async function workingSet(browser) {
  if (process.platform !== "win32") return { read: async () => ({}), close: () => {} };
  const session = await browser.newBrowserCDPSession();
  const shell = spawn(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `
 while ($null -ne ($line = [Console]::ReadLine())) {
   $bytes = 0L
   foreach($id in $line.Split(',')) {
     try { $bytes += [Diagnostics.Process]::GetProcessById([int]$id).WorkingSet64 }
     catch { $bytes = -1; break }
   }
   [Console]::WriteLine($bytes)
 }`,
    ],
    { windowsHide: true },
  );
  const lines = createInterface({ input: shell.stdout });
  return {
    async read() {
      const { processInfo } = await session.send("SystemInfo.getProcessInfo");
      const ids = processInfo.filter((p) => p.type === "renderer").map((p) => p.id);
      if (!ids.length) return {};
      const answer = once(lines, "line", { signal: AbortSignal.timeout(30000) });
      shell.stdin.write(`${ids.join(",")}\n`);
      const bytes = Number((await answer)[0]);
      return { rendererCount: ids.length, rendererWorkingSetBytes: bytes > 0 ? bytes : null };
    },
    close() {
      shell.stdin.end();
      lines.close();
    },
  };
}
