import { campfires, restStep, safeRest } from "../combat/survival.ts";
import { Frustum, Matrix4, Vector3, type Camera, type Scene } from "three";
import type { Simulation } from "../core/simulation.ts";
import type { CombatState } from "../combat/encounter.ts";
import { useGame } from "../core/state";
import { interactions } from "./interaction.ts";
import { graphs, village } from "./village.ts";
import type { Riding } from "../player/riding.ts";
import { syncDuty, advance, distance, type Clear } from "./routine.ts";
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
	posts: { x: number; z: number }[],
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
	for (const n of world.people)
		if (n.def.roam)
			n.barriers = posts.filter((p) => distance(n, p) < (n.def.roam ?? 0) + 1);
	let tickIndex = 0;
	const views = world.people.map((n, i) =>
		residentView(scene, n, support, (i + 0.5) / world.people.length),
	);
	const p = sim.p;
	const frustum = new Frustum(),
		projection = new Matrix4();
	const eye = { x: 0, z: 0, facing: 0 };
	function observer() {
		eye.x = p.pos.x;
		eye.z = p.pos.z;
		eye.facing = p.facing;
		return eye;
	}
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
	let ride: Riding | undefined;
	function open() {
		if (!safe() || world.busy) return;
		const target = world.select(observer());
		if (ride && (ride.mounted || (target && "horse" in target))) {
			if (!ride.interact() && ride.ready()) {
				c.feedback =
					ride.h.speed > 0.15 ? "Stop Basil first" : "Clear the left stirrup";
				c.notice = 75;
			}
			return;
		}
		if (!world.open(observer())) return;
		publish();
		if (document.pointerLockElement) document.exitPointerLock();
	}
	return {
		people: world.people,
		connect(r: Riding) {
			ride = r;
			world.include({
				horse: true,
				get x() {
					return r.h.x;
				},
				get z() {
					return r.h.z;
				},
				get available() {
					return !r.mounted && r.ready();
				},
			});
		},
		sync(hour: number) {
			for (const n of world.people) syncDuty(n, hour);
		},
		open,
		tick(dt: number, hour: number) {
			if (world.resting) {
				world.check(p.pos, safe());
				if (!world.resting || !restStep(c, p)) cancel();
			}
			tickIndex++;
			for (let i = 0; i < world.people.length; i++) {
				const n = world.people[i];
				const d2 = (p.pos.x - n.x) ** 2 + (p.pos.z - n.z) ** 2;
				// Spread distant updates across ticks, including immediately after reset.
				const every =
					d2 > 42 ** 2 ? 30 : d2 > 20 ** 2 ? 4 : d2 > 10 ** 2 ? 2 : 1;
				n.elapsed += dt;
				if ((tickIndex + i) % every !== 0 && world.active?.npc !== n) continue;
				advance(
					n,
					n.neighbours,
					p.pos,
					world.active?.npc === n,
					clear,
					Math.min(0.09, n.elapsed),
					hour,
				);
				n.elapsed = 0;
			}
		},
		frame(dt: number, sync = false) {
			const ready = safe();
			world.check(p.pos, ready);
			if (useGame.getState().interaction && !world.busy) cancel();
			const show = ready && !world.busy && !ride?.mounted;
			const target = show ? world.select(observer()) : null;
			const prompt =
				ready && ride?.h.mode === "ride" && ride.h.speed <= 0.15 && ride.ready()
					? ride.landing(true)
						? "Dismount Basil"
						: "Find space to dismount"
					: world.resting
						? "Stand up"
						: target
							? "horse" in target
								? "Mount Basil"
								: "fire" in target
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
			for (let i = 0; i < world.people.length; i++) {
				const n = world.people[i];
				views[i].frame(
					p.pos,
					camera,
					dt,
					show && distance(n, p.pos) < 10 && clear(p.pos, n),
					target === n,
					frustum,
					sync,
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
