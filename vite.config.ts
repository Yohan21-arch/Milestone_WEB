import {
	createReadStream,
	existsSync,
	readFileSync,
	readdirSync,
} from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
const allowed = new Set([
	"alderfall-forest-vegetation_v002.glb",
	"civilian-F-v002.glb",
	"civilian-M-v002.glb",
	"forest-wolf_v002.glb",
	"medieval-timber-frame-house_v001_high.glb",
	"medieval-timber-frame-house_v001_low.glb",
	"medieval-timber-frame-house_v001_medium.glb",
	"medieval-wooden-barrel_v001.glb",
	"modular-ancient-stone-ruins_v001.glb",
	"professions-v001.glb",
	"rookie-013-1.glb",
	"rookie-swordsman_combat-v001.glb",
]);
export default defineConfig(({ command, isPreview }) => {
	const rider = command === "serve" && !isPreview && existsSync("src/player/rider.js");
	const local =
		command === "serve" &&
		!isPreview &&
		existsSync("src/world/estate.json") &&
		["manor", "stable", "smithy"].every((id) =>
			existsSync("public/models/estate/" + id + "-low.glb"),
		);
	return {
		define: { "import.meta.env.LOCAL_ESTATE": JSON.stringify(local) },
		resolve: {
			alias: [
				...local ? [] : [{
					find: /^(?:\.\/|\.\.\/world\/)estate\.json$/,
					replacement: resolve("src/world/publicLots.json"),
				}],
				...rider ? [] : [{
					find: /^\.\/rider\.js$/,
					replacement: resolve("src/player/unmounted.js"),
				}],
			],
		},
		// Public builds are opt-in per file. Never sweep the ignored estate directory.
		build: { copyPublicDir: false },
		plugins: [
			{
				name: "local-assetlab",
				apply: "serve",
				configureServer(server) {
					const boar = resolve(
						server.config.root,
						"../../Milestone_WEB_AssetLab/exports/017-brute-v002/brute_v002.glb",
					);
					server.middlewares.use((req, res, next) => {
						const horse = req.url === "/__local/horse.glb";
						const estate = req.url?.startsWith("/models/estate/");
						if (!horse && !estate && req.url !== "/__local/pack-boar.glb")
							return next();
						const file = horse
							? resolve(
									server.config.root,
									"../../Milestone_WEB_AssetLab/exports/018-horse-v001/horse_v001.glb",
								)
							: boar;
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
						if (estate) {
							if (local) return next();
							res.statusCode = 404;
							res.end();
							return;
						}
						if (
							(horse && !rider) ||
							(!horse && process.env.MILESTONE_PACK_BOAR === "off") ||
							!existsSync(file)
						) {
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
			{
				name: "public-game-assets",
				apply: "build",
				buildStart() {
					const files = [
						"soil.png",
						"valley.png",
						"valley.svg",
						...readdirSync("public/models")
							.filter((name) => allowed.has(name))
							.map((name) => "models/" + name),
					];
					for (const fileName of files)
						this.emitFile({
							type: "asset",
							fileName,
							source: readFileSync(resolve("public", fileName)),
						});
				},
			},
		],
	};
});
