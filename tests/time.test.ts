import { test } from "node:test";
import assert from "node:assert/strict";
import { daylight, formatTime, worldTime } from "../src/world/time.ts";

test("one game day in 3600 active seconds at different render rates", () => {
	for (const fps of [24, 60, 144]) {
		const t = worldTime();
		assert.equal(formatTime(t.hour), "08:00");
		for (let i = 0; i < 3600 * fps; i++) {
			t.step(1 / fps, false);
			if (i === 150 * fps - 1) assert.equal(formatTime(t.hour), "09:00");
		}
		assert.ok(Math.abs(t.hour - 8) < 1e-7);
	}
});
test("pause and visibility suppress elapsed time, normal map and rest advance equally", () => {
	const t = worldTime(23 + 59 / 60);
	t.step(800, true);
	t.step(500, false, true);
	assert.equal(formatTime(t.hour), "23:59");
	t.step(2.5, false);
	assert.equal(formatTime(t.hour), "00:00");
	t.step(2.5, false);
	assert.equal(formatTime(t.hour), "00:01");
	const rapid = worldTime(8, 120);
	rapid.step(30, false);
	assert.equal(formatTime(rapid.hour), "08:00");
});
test("lantern and sky blends are continuous at dusk, dawn and midnight", () => {
	for (const [h, l] of [
		[0, 1],
		[5.5, 1],
		[6, 0.5],
		[6.5, 0],
		[12, 0],
		[17.5, 0],
		[18, 0.5],
		[18.5, 1],
		[24, 1],
	])
		assert.equal(daylight(h).lamps, l);
	for (const h of [0, 5, 6, 7, 11, 16, 18, 20, 24]) {
		const a = daylight(h - 1e-6),
			b = daylight(h + 1e-6);
		for (const k of ["lamps", "day", "stars", "warmth"] as const)
			assert.ok(Math.abs(a[k] - b[k]) < 1e-5);
		assert.ok(Math.abs(Math.sin(a.angle) - Math.sin(b.angle)) < 1e-5);
	}
});
