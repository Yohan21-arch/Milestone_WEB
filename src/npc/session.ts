import { campfires, restStep, safeRest } from "../combat/survival.ts";
import { Frustum, Matrix4, Vector3, type Camera, type Scene } from "three";
import type { Simulation } from "../core/simulation.ts";
import type { CombatState } from "../combat/encounter.ts";
import { useGame } from "../core/state";
import { interactions } from "./interaction.ts";
import { graphs, village } from "./village.ts";
import { advance, distance, type Clear } from "./routine.ts";
import { residentView } from "./view.js";

import { sites, promptFor } from "../lore/sites.ts";
import { sessionLore } from "../lore/discovery.ts";
export function residents(
	scene: Scene,
	camera: Camera,
	sim: Simulation,
	c: CombatState,
	clear: Clear,
	support: (x: number, z: number) => number,
	packBoarAvailable: boolean,
) {
	const world = interactions(
		village,
		graphs,
		clear,
		{ flag: (_npc, id) => id === "pack-boar-available" && packBoarAvailable },
		sites,
		sessionLore,
		campfires,
		() => safeRest(c, sim.p),
	);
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
			!c.drinking &&
			!c.parry &&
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
		c.resting = 0;
		if (useGame.getState().interaction) useGame.setState({ interaction: null });
	}
	function publish() {
		if (world.resting) {
			useGame.setState({
				prompt: "Stand up",
				interaction: { type: "rest", cancel },
			});
			return;
		}
		const site = world.reading;
		if (site) {
			useGame.setState({
				prompt: null,
				interaction: { type: "reading", site, cancel },
			});
			return;
		}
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
			interaction: {
				type: "talk",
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
			if (world.resting) {
				world.check(p.pos, safe());
				if (!world.resting || !restStep(c, p)) cancel();
			}
			for (const n of world.people) {
				advance(n, world.people, p.pos, world.active?.npc === n, clear, dt);
			}
		},
		frame(dt: number) {
			const ready = safe();
			world.check(p.pos, ready);
			if (useGame.getState().interaction && !world.busy) cancel();
			const show = ready && !world.busy;
			const target = show ? world.select(observer()) : null;
			const prompt = world.resting
				? "Stand up"
				: target
					? "fire" in target
						? "Rest"
						: "site" in target
							? promptFor(target.site)
							: "Talk to " + target.def.name
					: null;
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
