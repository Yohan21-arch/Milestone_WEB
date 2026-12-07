import type { Simulation } from "../core/simulation";
import type { Rig } from "./rig";
type Player = Simulation["p"];
const tau = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const unit = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => unit(x) ** 2 * (3 - 2 * unit(x));

// In-place pose curves share one distance-driven gait phase. The capsule owns translation.
export function animate(r: Rig) {
  let phase = 0,
    time = 0,
    speed = 0,
    air = 0,
    flight = 0,
    landing = 1,
    wasGround = true;
  function reset() {
    phase = time = speed = air = flight = 0;
    landing = 1;
    wasGround = true;
  }
  function pose(p: Player, dt: number, alpha: number) {
    const roll = p.roll ? (30 - p.roll + alpha) / 30 : 0;
    const turn = ease(roll),
      tuck = ease(roll / 0.24) * ease((1 - roll) / 0.23);
    if (p.ground && !wasGround) landing = 0;
    if (!p.ground && wasGround) flight = 0;
    wasGround = p.ground;
    time += dt;
    landing += dt;
    if (!p.ground) flight += dt;
    air = mix(air, +!p.ground, 1 - Math.exp(-dt * 22));
    speed = mix(speed, p.speed, 1 - Math.exp(-dt * 17));
    const moving = ease(speed / 0.94),
      run = ease((speed - 1.45) / 2),
      fast = ease((speed - 3.6) / 3.4);
    const stride = 1.24 + 0.76 * run + 1.28 * fast;
    const stance = 0.52 - 0.18 * run - 0.108 * fast;
    phase = (phase + ((dt * Math.min(p.speed, 7.3)) / stride) * (1 - air) * (1 - tuck)) % 1;
    const gait = moving * (1 - air) * (1 - tuck);
    const bend = (1 - tuck) * Math.sin(Math.PI * unit(landing / 0.21));
    const sway = Math.cos(tau * phase) * gait;
    const breath = Math.sin(time * 2.4);
    const leap = ease(flight / 0.19);
    const state = roll
      ? "dodge"
      : !p.ground
        ? flight < 0.14 && p.vy > 0
          ? "takeoff"
          : "airborne"
        : landing < 0.21
          ? "landing"
          : speed < 0.16
            ? "idle"
            : speed < 2.2
              ? "walk"
              : speed < 5
                ? "run"
                : "sprint";
    const bob = Math.cos(2 * tau * phase);
    const hip = 0.936 + gait * (-0.049 - 0.02 * run + (0.019 - 0.052 * run) * bob) - 0.105 * bend;
    // Raise the hips as the tucked head passes beneath them.
    const inverted = Math.max(0, -Math.cos(tau * turn + 0.91));
    r.hips.position.y = mix(hip, 0.64 + 0.285 * inverted ** 2, tuck);
    r.hips.rotation.set(-tau * turn, 0.06 * sway, 0.023 * sway - 0.12 * tuck);
    r.spine.rotation.set(
      -0.03 - 0.095 * gait * run - 0.12 * gait * fast - 0.25 * bend - 0.85 * tuck + 0.012 * breath,
      -0.19 * sway,
      0.022 * sway,
    );
    r.head.rotation.set(
      0.05 + 0.15 * fast * gait - 0.55 * tuck,
      0.117 * sway + 0.043 * Math.sin(time * 0.81) * (1 - gait),
      -0.034 * sway,
    );
    r.cloak.rotation.x = -0.035 - 0.28 * gait - 0.09 * air + 0.09 * tuck + 0.017 * Math.sin(time * 3);
    r.hem.rotation.x = 0.025 - 0.19 * gait + 0.06 * gait * bob + 0.07 * tuck;
    for (const { s, arm, elbow, hand, thigh, knee, foot } of r.sides) {
      const clock = (phase + (s === 1 ? 0.5 : 0) + stance / 2) % 1;
      const grounded = clock < stance;
      const swing = unit((clock - stance) / (1 - stance));
      const arc = Math.sin(Math.PI * swing);
      // Stance moves the ankle back at travel speed. A curved return lifts the heel first.
      const forward =
        0.052 * s * (1 - moving) +
        moving *
          stride *
          (grounded ? stance / 2 - clock : stance * (ease(swing) - 0.5) - 0.067 * Math.sin(tau * swing));
      const lift = moving * arc * (0.102 + 0.16 * run + 0.09 * fast) * (1.25 - 0.53 * swing);
      const down = Math.min(hip - 0.081 - lift, Math.sqrt(Math.max(0.12, 0.866 ** 2 - forward ** 2)));
      const flex = Math.acos(unit(Math.hypot(forward, down) / 0.868));
      const leg = Math.atan2(forward, down) + flex;
      const armDrive = forward * (1.04 + 0.65 * run);
      thigh.rotation.x = mix(mix(leg, s === 1 ? 0.53 + 0.54 * leap : -0.09 + 0.31 * leap, air), 1.88, tuck);
      knee.rotation.x = mix(mix(-2 * flex, -0.36 - 0.94 * leap, air), -2.29, tuck);
      foot.rotation.x = mix(-leg + 2 * flex - 0.42 * arc * moving, -0.34, Math.max(air, tuck));
      arm.rotation.x = mix(mix(-0.16 - armDrive - 0.23 * run, s * 0.57, air), 1.12, tuck);
      arm.rotation.z = s * (0.135 + (s < 0 ? 0.043 : 0) + 0.045 * run + 0.28 * air + 0.008 * breath);
      elbow.rotation.x = mix(0.31 + 0.62 * run + 0.26 * fast - 0.31 * armDrive + 0.36 * air, 1.23, tuck);
      hand.rotation.z = -s * 0.12;
    }
    return state;
  }
  return { pose, reset };
}
