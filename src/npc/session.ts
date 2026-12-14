import { Frustum, Matrix4, Vector3, type Camera, type Scene } from "three";
import type { Simulation } from "../core/simulation.ts";
import type { CombatState } from "../combat/encounter.ts";
import { useGame } from "../core/state";
import { interactions, selectNearby } from "./interaction.ts";
import { graphs, village } from "./village.ts";
import { advance, distance, type Clear } from "./routine.ts";
import { residentView } from "./view.js";

export function residents(
	scene: Scene,
	camera: Camera,
	sim: Simulation,
	c: CombatState,
	clear: Clear,
	support: (x: number, z: number) => number,
) {
	const world = interactions(village, graphs, clear);
	const views = world.people.map((n, i) =>
		residentView(scene, n, support, (i + 0.5) / world.people.length),
	);
	const p = sim.p;
	const frustum = new Frustum(),
		projection = new Matrix4();
	const observer = () => ({ x: p.pos.x, z: p.pos.z, facing: p.facing });
	function safe() {
		const s = useGame.getState();
		return (
			!s.paused &&
			!s.atlas &&
			c.health > 0 &&
			p.ground &&
			!p.roll &&
			!c.attack &&
			!c.equip &&
			!c.guard &&
			!c.broken &&
			!c.hurt &&
			c.threatDistance > 7
		);
	}
	function cancel() {
		world.cancel();
		if (useGame.getState().dialogue) useGame.setState({ dialogue: null });
	}
	function publish() {
		const active = world.active;
		const page = active?.dialogue.page;
		if (!active || !page) {
			cancel();
			return;
		}
		const { name, profession } = active.npc.def;
		const { x, z } = active.npc;
		const speakerX = new Vector3(x, support(x, z) + 1.5, z).project(camera).x;
		useGame.setState({
			prompt: null,
			dialogue: {
				name,
				profession,
				page,
				cancel,
				speakerX,
				choose(index) {
					world.check(p.pos);
					if (!safe() || !world.active) {
						cancel();
						return;
					}
					if (world.active !== active || active.dialogue.page !== page) return;
					active.dialogue.choose(page, index);
					publish();
				},
			},
		});
	}
	function open() {
		if (!safe() || !world.open(observer())) return;
		publish();
		if (document.pointerLockElement) document.exitPointerLock();
	}
	return {
		open,
		tick(dt: number) {
			for (const n of world.people) {
				advance(n, world.people, p.pos, world.active?.npc === n, clear, dt);
			}
		},
		frame(dt: number) {
			world.check(p.pos);
			const ready = safe();
			if (useGame.getState().dialogue && (!world.active || !ready)) cancel();
			const show = ready && !world.active;
			const target = show
				? selectNearby(world.people, observer(), clear)
				: null;
			const prompt = target?.def.name ?? null;
			if (useGame.getState().prompt !== prompt) useGame.setState({ prompt });
			camera.updateMatrixWorld();
			frustum.setFromProjectionMatrix(
				projection.multiplyMatrices(
					camera.projectionMatrix,
					camera.matrixWorldInverse,
				),
			);
			for (const [i, n] of world.people.entries()) {
				views[i].frame(
					p.pos,
					camera,
					dt,
					show && distance(n, p.pos) < 10 && clear(p.pos, n),
					target === n,
					frustum,
				);
			}
		},
		reset() {
			cancel();
			world.reset();
			for (const view of views) view.reset();
		},
		close() {
			cancel();
			useGame.setState({ prompt: null });
			for (const view of views) view.close();
		},
	};
}
