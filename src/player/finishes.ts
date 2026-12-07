import * as T from "three";
import { random } from "../world/land";

function texture(cloak: boolean) {
  const canvas = document.createElement("canvas");
  const width = 512,
    height = cloak ? 1024 : 512;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas textures unavailable");
  ctx.fillStyle = cloak ? "#176875" : "#efebe6";
  ctx.fillRect(0, 0, width, height);
  const rand = random(207);
  if (cloak) {
    // Mirrored embroidered laurel, mountain stars and the Swordsman crest.
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.translate(256, 0);
      ctx.scale(sign, 1);
      ctx.strokeStyle = ctx.fillStyle = "#c9a461";
      ctx.lineWidth = 3;
      ctx.stroke(new Path2D("M226 0V952H0 M238 0V974H0 M0 582 Q96 503 82 378"));
      ctx.fillRect(233, 0, 7, 971);
      ctx.fillRect(0, 967, 234, 9);
      for (let j = 0; j < 8; j++) {
        ctx.save();
        ctx.translate(81 - 1.08 * j * j, 405 + j * 20);
        ctx.rotate(j * 0.081);
        ctx.fill(new Path2D("M0 0 Q4 -18 20 -31 Q18 -7 0 0 M0 5 Q-15 -1 -14 -21 Q0 -12 0 5"));
        ctx.restore();
      }
      for (let j = 0; j < 10; j++) {
        const x = 12 + j * 22;
        ctx.fill(new Path2D(`M${x} 956 l5 5 -5 5 -5 -5Z`));
      }
      ctx.fillStyle = "#e9cb85";
      ctx.fill(
        new Path2D(
          "M0 286 L12 304 5 320 5 371 51 357 37 383 12 387 0 526Z M42 302 l4 14 9 5 -9 5 -4 14 -4 -14 -9 -5 9 -5Z",
        ),
      );
      ctx.restore();
    }
  }
  const pixels = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < width * height; i++) {
    // Darken the valleys of the longitudinal folds in indirect light.
    const u = (i % width) / width,
      v = i / (width * height);
    const fold = cloak ? 15 * Math.cos(15 * (2 * u - 1) + 0.55 * v) + 6 * Math.sin(30 * (2 * u - 1) - v) : 0;
    const variation = fold + (rand() - 0.5) * 36 + (cloak ? ((i % 3) - 1) * 5 : 0);
    for (let c = 0; c < 3; c++) pixels.data[4 * i + c] += variation;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.fillStyle = cloak ? "#dccfa329" : "#51443639";
  for (let i = 0; i < 900; i++) ctx.fillRect(rand() * width, rand() * height, 1, rand() * 21);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function finishes() {
  const wear = texture(false),
    embroidery = texture(true);
  const surface = (shininess: number, specular: number, map = wear) =>
    new T.MeshPhongMaterial({
      shininess,
      specular,
      map,
      vertexColors: true,
      side: T.DoubleSide,
    });
  const metal = surface(74, 0x979491);
  // Cheap broad sky/ground reflection in addition to the real sun highlight.
  metal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
   vec3 reflected = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float sky = smoothstep(-.1,.3,reflected.y);
   float ribbon = exp(-abs(reflected.y-.24)*8.);
   outgoingLight = outgoingLight*.68 + diffuseColor.rgb*(mix(vec3(.22,.15,.09),vec3(.56,.74,.98),sky)+1.5*ribbon);
   #include <opaque_fragment>`,
    );
  };
  return {
    materials: {
      metal,
      hide: surface(21, 0x302624),
      cloth: surface(5, 0x101010),
      cloak: surface(6, 0x141616, embroidery),
    },
    dispose() {
      wear.dispose();
      embroidery.dispose();
    },
  };
}
