import { height, random, road } from "../world/land.ts";
import { type Home, within } from "../world/habitats.ts";
import type { Navigation } from "./navigation.ts";
import { bearing, type Point } from "./rules.ts";
import { distance, turn } from "./target.ts";

// Ordinary range is local to a spawn. It never sets the combat leash.
export const roaming = { wolf: 4.9, boar: 6 };
type Walker = Point & { yaw: number; tick: number };
export function wander(nav: Navigation, home: Home, big: boolean) {
	const radius = big ? roaming.boar : roaming.wolf;
	const seed =
		Math.imul(Math.round(home.x * 100), 73856093) ^
		Math.imul(Math.round(home.z * 100), 19349663);
	let rng = random(seed),
		speed = 0,
		curve = 0,
		delay = 0,
		initial = 0;
	const target = { x: 0, z: 0 },
		prior = { x: 0, z: 0 };
	function reset() {
		rng = random(seed);
		speed = curve = 0;
		delay = (big ? 141 : 169) + Math.floor(rng() * 48);
		prior.x = home.x;
		prior.z = home.z;
	}
	reset();
	function safe(x: number, z: number) {
		return (
			within(home, x, z, radius) &&
			nav.open(x, z) &&
			(!home.den || (road(x, z) > 0.95 && height(x, z) > -0.65))
		);
	}
	function choose(w: Walker) {
		if (w.tick < delay) return false;
		// At most six short local rays per decision. The forward bias relaxes
		// near the edge of the patch so an animal can turn back in.
		for (let i = 0; i < 6; i++) {
			const a = rng() * 2 * Math.PI,
				r = radius * Math.sqrt(0.09 + 0.91 * rng());
			target.x = home.x + Math.sin(a) * r;
			target.z = home.z + Math.cos(a) * r;
			const d = distance(w, target);
			if (
				d < radius * 0.42 ||
				distance(prior, target) < radius * 0.36 ||
				(i < 2 && Math.cos(bearing(w, target) - w.yaw) < -0.4) ||
				!safe(target.x, target.z) ||
				!nav.clear(w, target)
			)
				continue;
			let valid = true,
				y = height(w.x, w.z);
			const count = Math.ceil(d / 0.45);
			for (let k = 1; k <= count; k++) {
				const x = w.x + ((target.x - w.x) * k) / count,
					z = w.z + ((target.z - w.z) * k) / count,
					h = height(x, z);
				if (Math.abs(h - y) > (0.78 * d) / count || !safe(x, z)) {
					valid = false;
					break;
				}
				y = h;
			}
			if (!valid) continue;
			prior.x = w.x;
			prior.z = w.z;
			initial = d;
			curve = (rng() - 0.5) * (big ? 0.59 : 1.06);
			speed = 0;
			delay = Math.floor((big ? 122 : 85) + rng() * 146);
			return true;
		}
		delay = w.tick + 46 + Math.floor(rng() * 49);
		return false;
	}
	function step(
		w: Walker,
		move: (yaw: number, speed: number) => boolean | undefined,
		pace: number,
	) {
		const d = distance(w, target);
		if (d < 0.065 || w.tick > 990) return false;
		const heading =
			bearing(w, target) + curve * Math.sin(Math.PI * Math.min(1, d / initial));
		const rate = (big ? 0.036 : 0.063) * Math.min(1, 0.4 + w.tick / 12);
		w.yaw = turn(w.yaw, heading, rate);
		const desired =
			Math.min(pace, Math.sqrt((big ? 3.2 : 5.2) * Math.max(0, d - 0.045))) *
			Math.max(0, Math.cos(heading - w.yaw));
		speed += Math.max(
			big ? -0.03 : -0.047,
			Math.min(big ? 0.026 : 0.048, desired - speed),
		);
		if (speed < 0.01) return true;
		const len = speed / 60,
			x = w.x - Math.sin(w.yaw) * len,
			z = w.z - Math.cos(w.yaw) * len;
		// A neighbour or the curved approach can invalidate the original ray.
		// Stop and reselect instead of pushing against the same obstacle.
		if (
			!safe(x, z) ||
			Math.abs(height(x, z) - height(w.x, w.z)) > len * 0.82 ||
			!move(w.yaw, speed)
		) {
			delay = 30 + Math.floor(rng() * 42);
			curve = 0;
			return false;
		}
		return true;
	}
	return { choose, step, reset };
}
