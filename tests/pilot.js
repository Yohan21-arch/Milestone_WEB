// Fixed-step QA inputs. Physics, navigation, attack eligibility and hit resolution remain live.
export function pilot(mode) {
	const l = window.lab,
		{ fight, sim, actions } = l;
	const road = [
		[0, 20],
		[5.5, 20.8],
		[13, 17],
		[17.2, 12.5],
		[21, 5],
		[20, -4],
		[17, -12],
		[12, -17.8],
		[7, -17.5],
		[2, -18],
		[0, -18.5],
		[0, -25],
		[0, -31],
	];
	const central = [
		[0, 15],
		[0, 4],
		[0, -9],
		[0, -18.5],
		[0, -25],
		[0, -31],
		[0, -24],
		[0, -10],
		[0, 4],
		[0, 24],
	];
	let i = 0,
		tick = 0,
		dead = 0,
		round = 0,
		walked = 0,
		prev = null;
	const stats = { rounds: [], reached: [], distance: 0, minZ: 99, maxZ: -99 };
	const route = mode === "explore" ? central : road;
	function go(a, target) {
		const p = sim.p.pos,
			dx = target[0] - p.x,
			dz = target[1] - p.z;
		a.yaw = Math.atan2(-dx, -dz);
		a.forward = 1;
		return Math.hypot(dx, dz);
	}
	l.driver = (raw) => {
		const { w, c } = fight,
			p = sim.p.pos,
			a = {
				...raw,
				forward: 0,
				right: 0,
				sprint: false,
				jump: false,
				dodge: false,
				attack: false,
				draw: false,
				gap: false,
				interrupt: false,
				block: false,
			};
		tick++;
		if (prev) {
			const d = Math.hypot(prev.x - p.x, prev.z - p.z);
			if (d < 1) walked += d;
		}
		prev = p;
		stats.distance = walked;
		stats.minZ = Math.min(stats.minZ, p.z);
		stats.maxZ = Math.max(stats.maxZ, p.z);
		const battle =
			mode !== "explore" &&
			i >= 2 &&
			w.health &&
			(mode !== "film" || Math.hypot(p.x - w.x, p.z - w.z) < 9);
		if ((!w.health || !c.health) && mode === "combat") {
			if (++dead === 90) {
				stats.rounds.push({ ...c, enemyHealth: w.health });
				l.restart();
				dead = 0;
				i = 0;
				round++;
			}
			return a;
		}
		if (battle) {
			const d = go(a, [w.x, w.z]);
			a.forward = d > 1.45 ? 1 : 0;
			a.draw = !c.armed && !c.equip;
			if (c.armed) {
				if (!c.blocks && w.mode !== "recovery") {
					a.block = d < 1.65 || w.mode === "lunge";
					if (d > 1.7) a.block = false;
				} else if (!c.interrupts && w.mode === "anticipation" && !c.interrupt)
					a.interrupt = true;
				else if (c.blocks && !c.swings && w.mode === "recovery" && !c.gap)
					a.gap = true;
				else if (d < 1.94 && !(w.mode === "anticipation" && !c.interrupts))
					a.attack = true;
			}
		} else if (mode === "film" && i >= route.length) {
			a.draw = c.armed && !c.equip;
			l.done = true;
		} else {
			const target = route[i % route.length];
			if (go(a, target) < 0.52) {
				if (stats.reached.length < 400) stats.reached.push([i, tick]);
				i++;
				if (i >= route.length && mode !== "film") i = 0;
			}
			a.sprint = mode === "explore" ? tick % 640 < 145 : false;
			a.jump = mode === "explore" && tick % 1700 === 240;
			a.dodge = mode === "explore" && tick % 2100 === 500;
		}
		actions.input.yaw =
			mode === "film"
				? actions.input.yaw +
					Math.atan2(
						Math.sin(a.yaw - actions.input.yaw),
						Math.cos(a.yaw - actions.input.yaw),
					) *
						0.085
				: a.yaw;
		actions.input.pitch = 0.19;
		return a;
	};
	l.pilotStats = stats;
	return stats;
}
