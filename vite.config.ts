import { createReadStream, existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
// The accepted asset never enters the module graph, public directory or build.
export default defineConfig({
	plugins: [
		{
			name: "local-assetlab",
			configureServer(server) {
				const file = resolve(
					server.config.root,
					"../../Milestone_WEB_AssetLab/exports/017-brute-v002/brute_v002.glb",
				);
				server.middlewares.use((req, res, next) => {
					if (req.url !== "/__local/pack-boar.glb") return next();
					const host = req.headers.host ?? "";
					if (
						!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
							req.socket.remoteAddress ?? "",
						) ||
						!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
						(req.headers.origin && req.headers.origin !== "http://" + host) ||
						req.headers["sec-fetch-site"] === "cross-site"
					) {
						res.statusCode = 404;
						res.end();
						return;
					}
					res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
					res.setHeader("Cache-Control", "private, no-store");
					if (process.env.MILESTONE_PACK_BOAR === "off" || !existsSync(file)) {
						res.statusCode = 204;
						res.end();
						return;
					}
					res.setHeader("Content-Type", "model/gltf-binary");
					createReadStream(file)
						.on("error", () => res.destroy())
						.pipe(res);
				});
			},
		},
	],
});
