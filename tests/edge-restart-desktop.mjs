import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const html = (await readFile("dist/index.html", "utf8"))
  .replace("<head>", "<head><script src='/edge-client.js'></script>")
  .replace(
    "</body>",
    "<button id='edge-run' style='position:fixed;left:20px;top:20px;z-index:9999;padding:16px'>Loading Edge restart validation</button></body>",
  );
const evidenceDirectory = "test-results/b1-b/msedge";
await mkdir(evidenceDirectory, { recursive: true });
const type = { js: "text/javascript", css: "text/css" };
createServer(async (req, res) => {
  try {
    if (req.url === "/") res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html);
    else if (req.url === "/edge-client.js")
      res
        .writeHead(200, { "Content-Type": "text/javascript" })
        .end(await readFile("tests/edge-restart-page.js"));
    else if (
      req.url === "/result" &&
      req.method === "POST" &&
      req.headers.origin === "http://127.0.0.1:4177"
    ) {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 64000) {
          res.writeHead(413).end();
          return;
        }
      }
      const report = JSON.parse(body);
      await writeFile(`${evidenceDirectory}/restarts-desktop.json`, `${JSON.stringify(report, null, 2)}\n`);
      console.log(report.cyclesCompleted, report.errors, report.postRestartInputs);
      res.writeHead(204).end();
    } else if (/^\/assets\/[\w-]+\.(js|css)$/.test(req.url)) {
      const file = await readFile(`dist${req.url}`);
      res.writeHead(200, { "Content-Type": type[req.url.split(".").at(-1)] }).end(file);
    } else res.writeHead(404).end();
  } catch (error) {
    console.error(error.message);
    res.writeHead(500).end();
  }
}).listen(4177, "127.0.0.1", () => console.log("http://127.0.0.1:4177/"));
