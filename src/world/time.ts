export const cycleSeconds = 3600;
const wrap = (h: number) => ((h % 24) + 24) % 24;
const smooth = (x: number) => {
	const u = Math.min(1, Math.max(0, x));
	return u * u * (3 - 2 * u);
};
export function formatTime(hour: number) {
	const minute = Math.floor(wrap(hour) * 60 + 1e-7) % 1440;
	return (
		String(Math.floor(minute / 60)).padStart(2, "0") +
		":" +
		String(minute % 60).padStart(2, "0")
	);
}
export function daylight(hour: number) {
	const h = wrap(hour),
		edge = 6 - Math.abs(12 - h);
	return {
		lamps: 1 - smooth(edge + 0.5),
		day: smooth((edge + 1.6) / 3.6),
		stars: 1 - smooth((edge + 2) / 2.3),
		warmth: 1 - smooth(Math.abs(edge - 0.45) / 2.55),
		angle: ((h - 6) * Math.PI) / 12,
	};
}
export function worldTime(initial = 8, rate = 1) {
	let elapsed = 0,
		animation = 0;
	return {
		get hour() {
			return wrap(initial + elapsed / 150);
		},
		get animation() {
			return animation;
		},
		advanceTwoHours() { elapsed = (elapsed + cycleSeconds / 12) % cycleSeconds; },
    step(delta: number, paused: boolean, suspended = false) {
			if (paused || suspended || !Number.isFinite(delta) || delta <= 0) return;
			elapsed = (elapsed + delta * rate) % cycleSeconds;
			animation += delta;
		},
	};
}
