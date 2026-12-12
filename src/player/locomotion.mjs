const bands = [
	["Idle", 0],
	["Walk", 1.2],
	["Run", 3.6],
	["Sprint", 7],
];
const clamp = (t) => Math.max(0, Math.min(1, t));
// Returned times are clip-local seconds. Advance the shared phase from actual horizontal travel.
// Keep this presentation state per character; stop driving it while combat, jump or roll owns the pose.
export function advanceGait(
	previousPhase,
	speed,
	distance,
	duration,
	leftContactPhase,
) {
	const v = Math.max(0, speed);
	let band = bands.findIndex(([, s]) => s >= v);
	if (band < 0) band = 3;
	const [hi, high] = bands[band],
		[lo, low] = bands[Math.max(0, band - 1)];
	const x = high > low ? clamp((v - low) / (high - low)) : 1;
	const blend = x * x * (3 - 2 * x);
	const weights = { Idle: 0, Walk: 0, Run: 0, Sprint: 0 };
	weights[lo] += 1 - blend;
	weights[hi] += blend;
	const moving = bands.slice(1).reduce((a, [n]) => a + weights[n], 0);
	const stride = moving
		? bands
				.slice(1)
				.reduce((a, [n, s]) => a + weights[n] * s * duration[n], 0) / moving
		: 1;
	const phase = (previousPhase + distance / stride) % 1;
	const time = Object.fromEntries(
		bands
			.slice(1)
			.map(([n]) => [n, ((phase + leftContactPhase[n] + 1) % 1) * duration[n]]),
	);
	return { phase, weights, time, stride };
}
