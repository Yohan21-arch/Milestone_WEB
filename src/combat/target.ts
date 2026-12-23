import { type Point, bearing } from "./rules.ts";
export const distance = (a: Point, b: Point) =>
	Math.hypot(a.x - b.x, a.z - b.z);
export function turn(yaw: number, to: number, limit: number) {
	const delta = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw));
	return yaw + Math.max(-limit, Math.min(limit, delta));
}
export const lockRules = {
	acquire: 18,
	release: 24,
	blindTicks: 48,
	kinds: ["mini-boss"],
};
export type Candidate = Point & { kind: string; health: number };
export function targetLock<T extends Candidate>(
	visible: (a: Point, b: Point) => boolean,
	config = lockRules,
) {
	let current: T | null = null,
		blind = 0;
	function clear() {
		current = null;
		blind = 0;
	}
	return {
		get current() {
			return current;
		},
		clear,
		update(p: Point, alive: boolean, pool: readonly T[], toggle = false) {
			if (!alive) {
				clear();
				return;
			}
			if (toggle) {
				if (current) {
					clear();
					return;
				}
				let best = config.acquire;
				for (const w of pool) {
					const d = distance(p, w);
					if (
						w.health > 0 &&
						config.kinds.includes(w.kind) &&
						d <= best &&
						visible(p, w)
					) {
						best = d;
						current = w;
					}
				}
			} else if (current) {
				if (
					!pool.includes(current) ||
					current.health <= 0 ||
					distance(p, current) > config.release ||
					!config.kinds.includes(current.kind)
				)
					clear();
				else if (visible(p, current)) blind = 0;
				else if (++blind >= config.blindTicks) clear();
			}
		},
		yaw(p: Point) {
			return current ? bearing(p, current) : undefined;
		},
	};
}
