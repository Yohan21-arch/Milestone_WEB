import {loadAssets} from './world/assets.js';
import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import R from "@dimforge/rapier3d-compat";
import { PCFShadowMap } from "three";
import { Scene } from "./core/Scene";
import { presets, useGame } from "./core/state";
import { HUD } from "./ui/HUD";
import "./ui/style.css";

const camera = { fov: 56, near: 0.06, far: 160 };
function Game() {
  const q = useGame((s) => s.quality);
  return (
    <main>
      <Canvas
        camera={camera}
        dpr={Math.min(window.devicePixelRatio, presets[q].ratio)}
        shadows={{ type: PCFShadowMap }}
        gl={{ antialias: false }}
        fallback={<p>WebGL 2 is required. Enable graphics acceleration and reload.</p>}
      >
        <Scene />
      </Canvas>
      <HUD />
    </main>
  );
}
const target = document.getElementById("root");
if (target) {
  const root = createRoot(target);

  root.render(<div className="loading">Entering Alderfall Valley…</div>);
  Promise.all([R.init(),loadAssets()])
    .then(() => root.render(<Game />))
    .catch((error) => {console.error(error); root.render(<div className="loading">Could not load Alderfall. Check WebGL, WebAssembly and local assets.</div>)});
}
