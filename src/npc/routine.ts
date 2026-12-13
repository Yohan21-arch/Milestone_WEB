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
export function inhabitant(def: Definition) {
	return {
		def,
		...def.spawn,
		state: def.routine as State,
		available: true,
		waypoint: 0,
		wait: 0,
		moving: false,
	};
}
export type Resident = ReturnType<typeof inhabitant>;
export const distance = (a: Point, b: Point) =>
	Math.hypot(a.x - b.x, a.z - b.z);
function turn(n: Resident, target: number, dt: number) {
	const angle = target - n.yaw;
	n.yaw +=
		Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-10 * dt));
}
export function advance(
	n: Resident,
	others: Resident[],
	player: Point,
	talking: boolean,
	clear: Clear,
	dt: number,
) {
	const gap = distance(n, player);
	n.moving = false;
	if (!n.available || gap > 42) {
		n.state = "inactive";
		return;
	}
	const face = Math.atan2(n.x - player.x, n.z - player.z);
	const move = (x: number, z: number) => {
		const to = { x, z };
		if (
			!clear(n, to) ||
			others.some((o) => o !== n && o.available && distance(to, o) < 0.86)
		)
			return false;
		n.x = x;
		n.z = z;
		n.moving = true;
		return true;
	};
	// Yield to the player without adding dynamic blockers to the Rapier motor.
	if (gap < 0.8) {
		for (const angle of [face, face + 1.1, face - 1.1]) {
			const step = Math.min(0.8 - gap, dt * 10);
			if (move(n.x + Math.sin(angle) * step, n.z + Math.cos(angle) * step))
				break;
		}
	}
	if (talking || (gap < 1.65 && clear(player, n))) {
		n.state = talking ? "interacting" : "facing";
		turn(n, face, dt);
		return;
	}
	if (
		n.state === "interacting" ||
		n.state === "facing" ||
		n.state === "inactive"
	) {
		n.state = "returning";
		n.wait = 0.35;
	}
	if (n.wait > 0) {
		n.wait -= dt;
		return;
	}
	const { spawn, routine, waypoints } = n.def;
	const target =
		routine === "patrol" ? (waypoints?.[n.waypoint] ?? spawn) : spawn;
	const remaining = distance(n, target);
	if (remaining < 0.025) {
		n.state = routine;
		if (routine === "patrol" && waypoints?.length) {
			n.waypoint = (n.waypoint + 1) % waypoints.length;
			n.wait = 1.8;
		} else turn(n, spawn.yaw, dt);
		return;
	}
	const yaw = Math.atan2(n.x - target.x, n.z - target.z);
	turn(n, yaw, dt);
	if (Math.cos(yaw - n.yaw) < 0.85) return;
	const step = Math.min(remaining, dt * 1.2);
	if (move(n.x - Math.sin(yaw) * step, n.z - Math.cos(yaw) * step))
		n.state = "walking";
	else n.wait = 0.3;
}
