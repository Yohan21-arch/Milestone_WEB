export type Point = { x: number; z: number };
export type Clear = (a: Point, b: Point) => boolean;
export type Definition = {
	id: string;
	name: string;
	role: string;
	profession: string;
	spawn: Point & { yaw: number };
	radius: number;
	dialogue: string;
	model: string;
	tint: number;
	clips: { idle: string; walk: string };
	routine: "idle" | "patrol";
	seated?: boolean;
	roam?: number;
	stall?: Point;
	waypoints?: Point[];
};
type State =
	| "idle"
	| "patrol"
	| "walking"
	| "facing"
	| "interacting"
	| "returning"
	| "inactive";
type Neighbour = Point & { available: boolean };
export const duties: Record<string, string> = {
	bram: "survey",
	alden: "watch",
	jory: "watch",
	ralf: "watch",
	tor: "scout",
	sellen: "archery",
	wulf: "stores",
	edric: "forge",
	rowan: "market",
	bryn: "tend",
	nessa: "crop",
	tobin: "crop",
	linn: "bind",
	garran: "stores",
	odo: "stores",
	alys: "cart",
	willem: "rails",
	maud: "inspect",
	beth: "inspect",
	rose: "inspect",
	tessa: "gather",
	elsa: "gather",
	hilda: "inspect",
	piers: "stores",
	nell: "inspect",
	marta: "inspect",
	freya: "inspect",
	lewin: "inspect",
};
export function inhabitant(def: Definition) {
	const seed = Math.abs(Math.sin(def.spawn.x * 37 + def.spawn.z * 17));
	let value = (seed * 4294967295) >>> 0;
	return {
		random: () => {
			value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
			return value / 4294967296;
		},
		speed: 0,
		goal: { x: def.spawn.x, z: def.spawn.z },
		last: { x: def.spawn.x, z: def.spawn.z },
		travelling: false,
		barriers: [] as Point[],
		def,
		...def.spawn,
		state: def.routine as State,
		available: true,
		waypoint: 0,
		duty: def.seated ? "seated" : (duties[def.id] ?? "gather"),
		seed,
		night: false,
		phase: seed * 3,
		wait: def.roam
			? 1 + seed * 4
			: def.routine === "patrol" && def.id !== "orin"
				? 3 + seed * 5
				: 0,
		moving: false,
		blocked: 0,
		elapsed: 0,
		probe: { x: 0, z: 0 },
		neighbours: [] as Neighbour[],
	};
}
export type Resident = ReturnType<typeof inhabitant>;
export const distance = (a: Point, b: Point) =>
	Math.hypot(a.x - b.x, a.z - b.z);
function turn(n: Resident, target: number, dt: number) {
	const angle = target - n.yaw;
	n.yaw +=
		Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-7 * dt));
}
// Local routes form a small static neighbourhood. Build it once per session.
export function linkRoutes(people: Resident[]) {
	for (const n of people) {
		const reach = (r: Resident) =>
			Math.max(
				r.def.roam ?? 0,
				...(r.def.waypoints ?? []).map((p) => distance(p, r.def.spawn)),
			);
		n.neighbours = people.filter(
			(o) => n !== o && distance(n, o) < reach(n) + reach(o) + 4,
		);
	}
}
function move(
	n: Resident,
	others: Neighbour[],
	x: number,
	z: number,
	clear: Clear,
) {
	const p = n.probe;
	p.x = x;
	p.z = z;
	if (!clear(n, p)) return false;
	for (const o of others)
		if (n !== o && o.available && distance(p, o) < 0.86) return false;
	n.x = x;
	n.z = z;
	n.moving = true;
	return true;
}
// Every chord is checked against the indexed navigation solids. Keep the
// central lane, landing, trading tables and the sight line to the lore sign free.
function leavesLane(start: number, end: number, half: number) {
	// A resident displaced into a lane can exit on the nearer side.
	return (
		Math.abs(end) >= half &&
		(start === 0 || Math.sign(start) === Math.sign(end))
	);
}
function pick(n: Resident, clear: Clear) {
	const home = n.def.spawn,
		r = n.def.roam ?? 0;
	const to = n.goal;
	for (let i = 0; i < 8; i++) {
		const angle = n.random() * Math.PI * 2,
			span = r * Math.sqrt(n.random());
		to.x = home.x + Math.cos(angle) * span;
		to.z = home.z + Math.sin(angle) * span;
		const length = distance(n, to);
		if (
			length < 1.65 ||
			length > r * 1.35 ||
			distance(n.last, to) < 1.4 ||
			!clear(n, to)
		)
			continue;
		if (n.neighbours.some((o) => distance(o, to) < 1.45)) continue;
		if (home.x < -130 && !leavesLane(n.z - 64, to.z - 64, 1.25)) continue;
		if (Math.abs(home.x) < 10 && !leavesLane(n.x, to.x, 1.45)) continue;
		let open = true;
		for (let j = 1, count = Math.ceil(length / 0.35); j <= count; j++) {
			const x = n.x + ((to.x - n.x) * j) / count,
				z = n.z + ((to.z - n.z) * j) / count;
			if (
				(Math.abs(x + 154.62) < 1.2 && Math.abs(z - 68.5) < 1.35) ||
				(Math.abs(x + 158.6) < 1.4 && Math.abs(z - 59.5) < 1.85) ||
				n.barriers.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.68 ** 2)
			) {
				open = false;
				break;
			}
		}
		if (open) return true;
	}
	return false;
}
export function syncDuty(n:Resident,hour:number) {
 n.night = hour < 5.5 + n.seed || hour >= 18 + n.seed;
}
export function advance(
	n: Resident,
	others: Neighbour[],
	player: Point,
	talking: boolean,
	clear: Clear,
	dt: number,
	hour = 8,
) {
	const gap = distance(n, player),
		{ spawn, waypoints, routine, model } = n.def;
	const priorSpeed = n.speed;
	n.speed = 0;
	n.moving = false;
	syncDuty(n,hour);
	if (!n.available || gap > 42) {
		n.state = "inactive";
		return;
	}
	n.phase += dt * (0.91 + 0.16 * n.seed);
	const face = Math.atan2(n.x - player.x, n.z - player.z);
	const fixed = n.def.seated || model === "Smith" || model === "Merchant";
	if (talking) {
		n.state = "interacting";
		if (!fixed) turn(n, face, dt);
		return;
	}
	if (n.def.stall) {
		const shift = 0.09 * Math.sin(0.63 * n.phase);
		const along =
			(n.x - spawn.x) * Math.cos(spawn.yaw) -
			(n.z - spawn.z) * Math.sin(spawn.yaw);
		const stride = (shift - along) * (1 - Math.exp(-dt * 4));
		move(
			n,
			others,
			n.x + stride * Math.cos(spawn.yaw),
			n.z - stride * Math.sin(spawn.yaw),
			clear,
		);
		n.moving = false;
		n.state = "idle";
		turn(n, spawn.yaw + 0.22 * Math.sin(n.phase * 0.84), dt);
		return;
	}
	if (fixed) {
		n.state = "idle";
		return;
	}
	if (gap < 0.8 && n.def.id !== "bram") {
		const step = Math.min(0.8 - gap, dt * 2.35);
		for (const a of [face, face + 1.1, face - 1.1])
			if (
				move(
					n,
					others,
					n.x + Math.sin(a) * step,
					n.z + Math.cos(a) * step,
					clear,
				)
			)
				break;
	}
	if (gap < 1.65 && clear(player, n)) {
		n.state = "facing";
		turn(n, face, dt);
		return;
	}
	if (n.state === "interacting" || n.state === "facing") {
		n.state = "returning";
		n.wait = 0.35;
	}
	if (n.state === "inactive") n.state = routine;
	if (n.wait > 0) {
		if (n.state === "patrol") {
			const sweep = n.duty === "scout" ? 0.74 : n.duty === "watch" ? 0.42 : 0;
			const heading =
				n.duty === "archery" ? Math.atan2(n.x + 40, n.z - 175) : spawn.yaw;
			turn(n, heading + sweep * Math.sin(n.phase * 0.85), dt);
		}
		n.wait -= dt;
		return;
	}
	if (n.def.roam && !n.travelling) {
		if (!pick(n, clear)) {
			n.wait = 0.75 + n.random();
			return;
		}
		n.last.x = n.x;
		n.last.z = n.z;
		n.travelling = true;
	}
	const target = n.def.roam ? n.goal : (waypoints?.[n.waypoint] ?? spawn);
	const remaining = distance(n, target);
	if (remaining < 0.0001) {
		if (n.def.roam) {
			n.travelling = false;
			n.state = "idle";
			n.wait = (2.6 + 4 * n.random()) * (n.night ? 1.8 : 1);
			return;
		}
		n.state = routine;
		n.blocked = 0;
		if (waypoints?.length) {
			n.waypoint = (n.waypoint + 1) % waypoints.length;
			const duty = n.duty;
			const watch = duty === "watch" || duty === "scout";
			n.wait =
				(watch ? 4 : n.def.id === "orin" ? 1.4 : 5.5) +
				n.seed * 2 +
				Math.sin(n.phase) * 0.55;
			if (n.def.id === "bram") n.wait = 1.35 + 2 * n.random();
			else if (n.night && !watch) n.wait *= 2.4;
		} else turn(n, spawn.yaw, dt);
		return;
	}
	const yaw = Math.atan2(n.x - target.x, n.z - target.z);
	turn(n, yaw, dt);
	if (Math.cos(yaw - n.yaw) < 0.85) {
		n.state = "returning";
		return;
	}
	const pace =
		n.def.id === "bram" ? 1.03 : n.def.roam ? 0.88 + n.seed * 0.26 : 1.2;
	const step = Math.min(
		remaining,
		dt * Math.min(pace, priorSpeed + dt * 4.9, Math.sqrt(8 * remaining)),
	);
	if (
		move(
			n,
			others,
			n.x - Math.sin(yaw) * step,
			n.z - Math.cos(yaw) * step,
			clear,
		)
	) {
		n.speed = step / dt;
		n.state = "walking";
		n.blocked = 0;
	} else {
		n.blocked++;
		n.wait = 0.35 + n.seed * 0.3;
		n.state = "returning";
		if (n.def.roam) {
			n.travelling = false;
			n.blocked = 0;
		}
		if (n.blocked >= 3 && waypoints?.length) {
			n.waypoint = (n.waypoint + 1) % waypoints.length;
			n.blocked = 0;
		}
	}
}
