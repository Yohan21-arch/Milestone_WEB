import * as T from "three";
import { height } from "../world/land.ts";

// The elevation under a foot can differ substantially from the capsule centre.
// Query only walkable surfaces, excluding vertical walls and overhead geometry.
export function supportField(solids) {
	const tiles = solids.filter((s) => s.tag === "stone_floor");
	const ramp = solids.find((s) => s.tag === "ramp");
	return function support(x, z) {
		let y = height(x, z);
		if (!ramp || Math.abs(z - ramp.z) > 9 || Math.abs(x - ramp.x) > 7) return y;
		for (const t of tiles) {
			if (Math.abs(x - t.x) <= t.w * 0.5 && Math.abs(z - t.z) <= t.d * 0.5)
				y = Math.max(y, t.y + t.h * 0.5);
		}
		const along = (ramp.z + ramp.d * 0.5 - z) / ramp.d;
		if (Math.abs(x - ramp.x) < ramp.w * 0.5 && along >= 0 && along <= 1) {
			// Soften the six tread edges while keeping the motor on its continuous ramp.
			const steps = along * 6,
				fraction = steps - Math.floor(steps);
			const tread = Math.min(
				6,
				Math.floor(steps) + T.MathUtils.smoothstep(fraction, 0, 0.32),
			);
			y = Math.max(y, ramp.y + (ramp.h * tread) / 6);
		}
		return y;
	};
}

const up = new T.Vector3(0, 1, 0);
const clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;
function hermite(a, b, ma, mb, t) {
	const s = t * t;
	return (
		(2 * s * t - 3 * s + 1) * a +
		(s * t - 2 * s + t) * ma +
		(-2 * s * t + 3 * s) * b +
		(s * t - s) * mb
	);
}
// C1 swing curve with a bounded heel recovery. Stance velocity cancels body travel.
export function strideOffset(u, half, rear, front, tangent) {
	if (u < 0.18) return hermite(half, rear, 0.18 * tangent, 0, u / 0.18);
	if (u < 0.78) return hermite(rear, -front, 0, 0, (u - 0.18) / 0.6);
	return hermite(-front, -half, 0, 0.22 * tangent, (u - 0.78) / 0.22);
}

export function grounding(root, model, support) {
	const hips = model.getObjectByName("Hips");
    const fitted=!!model.getObjectByName("Chest");
	const legs = ["Left", "Right"].map((side, i) => {
		const thigh = model.getObjectByName(side + "Thigh"),
			shin = model.getObjectByName(side + "Shin"),
			foot = model.getObjectByName(side + "Foot");
		return {
			thigh,
			shin,
			foot,
			side: i ? 1 : -1,
                toe: model.getObjectByName(side+"Toe"),
			a: shin.position.length(),
			b: foot.position.length(),
			target: new T.Vector3(),
			anchor: new T.Vector3(),
			locked: false,
			orientation: new T.Quaternion(),
		};
	});
	const delta = new T.Vector3(),
		axis = new T.Vector3(),
		hip = new T.Vector3(),
		knee = new T.Vector3(),
		actual = new T.Vector3(),
		pole = new T.Vector3(),
		normal = new T.Vector3(),
		forward = new T.Vector3();
	const parent = new T.Quaternion(),
		rot = new T.Quaternion(),
		tilt = new T.Quaternion(),
		world = new T.Quaternion();
	function pointAt(joint, end, target) {
		hip.setFromMatrixPosition(joint.matrixWorld);
		actual.setFromMatrixPosition(end.matrixWorld).sub(hip).normalize();
		delta.subVectors(target, hip).normalize();
		joint.getWorldQuaternion(world);
		joint.parent.getWorldQuaternion(parent).invert();
		rot.setFromUnitVectors(actual, delta);
		joint.quaternion.copy(parent).multiply(rot).multiply(world).normalize();
		joint.updateWorldMatrix(false, true);
	}
	function solve(leg) {
		const { thigh, shin, foot, target, a, b } = leg;
		hip.setFromMatrixPosition(thigh.matrixWorld);
		axis.subVectors(target, hip);
		const length = clamp(axis.length(), 0.12, a + b - 0.001);
		axis.normalize();
		const along = (a * a + length * length - b * b) / (2 * length);
		pole.copy(forward).addScaledVector(axis, -forward.dot(axis)).normalize();
		knee
			.copy(hip)
			.addScaledVector(axis, along)
			.addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
		pointAt(thigh, shin, knee);
		pointAt(shin, foot, target);
		foot.parent.getWorldQuaternion(parent).invert();
		foot.quaternion.copy(parent).multiply(leg.orientation).normalize();
	}
	function reset() {
		for (const leg of legs) {
			leg.locked = false;
			leg.anchor.set(0, 0, 0);
		}
	}
	function apply(phase, w, travel, compression, speed, armed=0, intensity=0, strafe=0, approach=1) {
		const moving = 1 - w.Idle,
			run = w.Run,
			sprint = w.Sprint,
			walk = w.Walk;
		const stride = travel,
			duty =
				(0.46 * walk + (fitted?.251:.245) * run + (fitted?.153:.16) * sprint) / Math.max(0.001, moving);
		const half = stride * duty * 0.5;
		const bounce = 0.5 - 0.5 * Math.cos(phase * Math.PI * 4 - (fitted?.1:0));
		const rest = hips.position.y;
		// The export's hips were lowered to reach the old swing targets. Refit height
		// and ankle targets together, retaining the retargeted hip twist and sway.
		hips.position.y =
			rest * w.Idle +
			walk * (0.855 + 0.025 * bounce) +
			run * (fitted ? .823+.06*bounce : .815+.05*bounce) +
			sprint * (0.805 + (fitted?.078:.064) * bounce) -
			compression;
		hips.position.x += 0.014 * (fitted?walk:moving) * Math.cos(phase * 2 * Math.PI);
		root.updateMatrixWorld(true);
		forward.set(0, 0, -1).applyQuaternion(model.quaternion);
		let drop = 0;
		for (const leg of legs) {
			const { side, target, anchor } = leg;
			const cycle = (phase + (side > 0 ? 0.5 : 0) + duty * 0.5) % 1;
			const u = clamp((cycle - duty) / (1 - duty), 0, 1);
			let z = (cycle - duty * 0.5) * stride;
			if (cycle > duty) {
				const rear = half + 0.045 * walk + 0.125 * run + 0.215 * sprint;
				const tangent=stride*(1-duty)
 // Keep swing velocity continuous through the last few centimetres of boot travel.
 // A fixed 32 mm lead on a 3.5 m sprint forced a late reversal against the ground.
 const reach=.032+.126*sprint+.055*run
 z=strideOffset(u,half,rear,half+reach,tangent)
 if(sprint+run>.01){
   const release=1-smooth(u,.028,.119)
   const land=smooth(u,.90,.965)
   z=T.MathUtils.lerp(z,half+u*tangent,release*(sprint+run))
   z=T.MathUtils.lerp(z,-half-(1-u)*tangent,land*(sprint+run))
 }
			}
			const running=run+sprint;
            const swing=Math.max(0,Math.sin(Math.PI*Math.pow(u,.79)));
            // Early heel recovery followed by a higher passing knee. The boot
            // meets the planted trajectory at both ends with zero lift speed.
            const lift=fitted
                ? .092*walk*Math.pow(swing,1.6)+(.313*run+.364*sprint)*Math.pow(swing,1.56)
                : (.092*walk+.235*run+.31*sprint)*Math.pow(swing,1.6);
            if(fitted && !leg.locked && cycle>duty){
                z-=.065*running*Math.sin(Math.PI*u)**2*smooth(u,.18,.53);
            }
			const lateral = side*(.104+(fitted?.058*w.Idle*(1-armed):0)+.009*moving-(fitted?.034*(run+sprint):0)+armed*(.034+.031*intensity)*(w.Idle+.65*walk))
 const stagger=side*(.045+armed*(.035+.103*intensity))*w.Idle
			target
				.set(lateral - clamp(z*strafe,-.155,.155)*moving, 0, z * moving * approach + stagger + side*Math.abs(strafe)*.087)
				.applyQuaternion(model.quaternion)
				.add(root.position);
			const planted = cycle <= duty || moving < 0.03;
            if(leg.toe){
                const release=smooth(u,0,.12)*(1-smooth(u,.12,.45));
                leg.toe.rotation.x=planted?0:release*moving*(.105+.095*run+.14*sprint);
            }
			if (planted) {
				if (!leg.locked) anchor.copy(target);
				const drift = Math.hypot(target.x - anchor.x, target.z - anchor.z);
				const limit = speed < .06 ? .01 : .078;
				if (drift > limit) anchor.lerp(target, 1 - limit / drift);
				target.x = anchor.x;
				target.z = anchor.z;
			} else if (leg.locked) {
				anchor.sub(target).clampLength(0,.068);anchor.y=0;
			}
			if (!planted) target.addScaledVector(anchor, 1 - smooth(u, 0, 0.23));
			leg.locked = planted;
			const x = target.x,
				tz = target.z;
			let y=support(x,tz)
 const tread=Math.abs(x)<1.05&&tz< -27.25&&tz> -30.79
 // Use the leading toe and heel when a boot crosses a riser. Do not change the ramp collider.
 if(tread){
  const toe=tz+forward.z*.176,heel=tz-forward.z*.075
  const edge=forward.z<0?toe:heel
  const r=T.MathUtils.clamp((-27.5-edge+.064)*2,0,6)
  const contact=support(x,-27.5)+.14*Math.min(6,Math.floor(r)+smooth(r%1,0,.125))
  y=Math.max(y,contact,support(x,toe),support(x,heel))
 }
			target.y =
				root.position.y +
				0.081 +
				lift +
				clamp(y-root.position.y,-.22,tread?.31:.22);
			normal
				.set(
					support(x - 0.11, tz) - support(x + 0.11, tz),
					0.22,
					support(x, tz - 0.11) - support(x, tz + 0.11),
				)
				.normalize();
			if(tread)normal.copy(up);else normal.lerp(up,smooth(lift,.012,.14)).normalize();
			tilt.setFromUnitVectors(up, normal);
			leg.foot.getWorldQuaternion(world);
			leg.orientation.slerpQuaternions(
				tilt.multiply(model.quaternion),
				world,
				smooth(lift, 0.01, 0.16) * (fitted?.88:.76),
			);
			if(fitted)leg.orientation.multiply(rot.setFromAxisAngle(up,-side*.28*w.Idle*(1-.52*armed)));
            hip.setFromMatrixPosition(leg.thigh.matrixWorld);
            const reach = leg.a + leg.b - 0.004;
			const vertical = Math.sqrt(
				Math.max(0.04, reach * reach - (x - hip.x) ** 2 - (tz - hip.z) ** 2),
			);
			drop = Math.max(drop, hip.y - target.y - vertical);
		}
		hips.position.y -= Math.min(.125,drop);
		hips.updateWorldMatrix(true, true);
		for (const leg of legs) solve(leg);
	}
	// Correct only planted ankles. Moving the pelvis here would desynchronise the blade.
	function conform() {
		root.updateMatrixWorld(true);
		for (const leg of legs) {
			leg.target.setFromMatrixPosition(leg.foot.matrixWorld);
			const { x, y, z } = leg.target;
			const lift = y - root.position.y - 0.079;
			if (lift > 0.13) continue;
			leg.foot.getWorldQuaternion(leg.orientation);
			forward
				.setFromMatrixPosition(leg.shin.matrixWorld)
				.sub(hip.setFromMatrixPosition(leg.thigh.matrixWorld))
				.normalize();
			leg.target.y +=
				clamp(support(x, z) - root.position.y, -0.17, 0.17) *
				(1 - smooth(lift, 0.025, 0.13));
			solve(leg);
		}
	}
	return { apply, reset, conform };
}
