import * as T from "three";
import type { CombatState } from "./encounter";
// One reusable impact ring and short original synthesized transients.
export function impactFeedback(
	scene: T.Scene,
	canvas: HTMLCanvasElement,
	camera: T.Camera,
) {
	let audio: AudioContext | undefined,
		life = 0,
		hits = 0,
		blocks = 0,parries=0;
	const ring = new T.Mesh(
		new T.RingGeometry(0.032, 0.05, 12),
		new T.MeshBasicMaterial({
			color: 0xf1d4a6,
			transparent: true,
			opacity: 0,
			depthWrite: false,
		}),
	);
	ring.visible = false;
	scene.add(ring);
	function unlock() {
		try {
			audio ??= new AudioContext();
			if (audio.state === "suspended") void audio.resume().catch(() => {});
		} catch {
			/* Browser audio is optional. */
		}
	}
	canvas.addEventListener("pointerdown", unlock);
	function sound(block: boolean) {
		if (audio?.state !== "running") return;
		const osc = audio.createOscillator(),
			gain = audio.createGain(),
			t = audio.currentTime;
		osc.type = block ? "triangle" : "sine";
		osc.frequency.setValueAtTime(block ? 620 : 142, t);
		osc.frequency.exponentialRampToValueAtTime(block ? 235 : 53, t + 0.07);
		gain.gain.setValueAtTime(0.0001, t);
		gain.gain.exponentialRampToValueAtTime(0.065, t + 0.004);
		gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
		osc.connect(gain).connect(audio.destination);
		osc.onended = () => {
			osc.disconnect();
			gain.disconnect();
		};
		osc.start(t);
		osc.stop(t + 0.1);
	}
	return {
		step(c: CombatState, dt: number) {
			if (c.hits > hits) {
				ring.position.set(c.contact.x, c.contact.y, c.contact.z);
				life = 0.105;
				sound(false);
			}
			if (c.blocks > blocks||c.parries>parries) sound(true);
 parries=c.parries;
			hits = c.hits;
			blocks = c.blocks;
			life = Math.max(0, life - dt);
			ring.visible = life > 0;
			if (ring.visible) {
				ring.quaternion.copy(camera.quaternion);
				ring.scale.setScalar(1.5 - (0.5 * life) / 0.105);
				ring.material.opacity = (life / 0.105) * 0.75;
			}
		},
		close() {
			canvas.removeEventListener("pointerdown", unlock);
			if (audio) void audio.close();
			ring.removeFromParent();
			ring.geometry.dispose();
			ring.material.dispose();
		},
	};
}
