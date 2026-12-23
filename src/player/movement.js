import {survivalPose} from './survivalPose.js'
import { attacks } from '../combat/rules.ts';
import {articulation} from './humanoid.js'
import {readiness} from './readiness.js'
import * as T from "three";
import { combatClips } from "../combat/blade.ts";
import { advanceGait } from "./locomotion.mjs";
import contact from "./contact.json";
import { grounding } from "./grounding.js";

const cycleNames = ["Idle", "Walk", "Run", "Sprint"];
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const clamp = T.MathUtils.clamp;
const combatPose = new Set([
	"Draw",
	"Sheathe",
	"Hit",
	"Defeat",
	"RaisedGuard",
	"GuardImpact",
	"Stagger",
]);

// The mixer is authoritative for authored pose samples. Save and restore its output
// so visual IK and additive offsets cannot feed back into the next mixer evaluation.
export function movement(actor, support,seated) {
 const survival=survivalPose(actor,seated)
	const { root, model, actions, mixer } = actor;
	const stance=readiness(model);
 const fitted=!!model.getObjectByName('Chest');
 const contacts=fitted?{...contact,Run:0,Sprint:0}:contact;
 const mantle=model.getObjectByName('Mantle'),hem=model.getObjectByName('Hem');
 let clothYaw=0, clothLift=0, follow=0;
 const distribute=articulation(model);
 const legs = grounding(root, model, support);
	const upper = model.getObjectByName("Spine"),
		head = model.getObjectByName("Head");
	const durations = Object.fromEntries(
		cycleNames.map((n) => [n, actions[n].getClip().duration]),
	);
	const bones = actor.parts[0].skeleton.bones.map((b) => ({
		b,
		p: b.position.clone(),
		q: b.quaternion.clone(),
		fromP: b.position.clone(),
		fromQ: b.quaternion.clone(),
	}));
	const prev = new T.Vector3();
	const inverse = new T.Quaternion(),
		pitchOffset = new T.Quaternion(),
		axis = new T.Vector3();
	let armedBlend = 0;
	let state = "",
		phase = 0,
		idle = 0,
		age = 0,
		air = 0,
		landing = 0,
		runningLanding = false,
		fade = 0,
		visualSpeed = 0,
		lean = 0,
		bank = 0,
		yaw = 0,
		lastSpeed = 0;
	function restore() {
		for (const { b, p, q } of bones) {
			b.position.copy(p);
			b.quaternion.copy(q);
		}
	}
	function reset() {
		restore();
		actor.reset();survival.reset();stance.reset();clothYaw=clothLift=follow=0;
		legs.reset();
		state = "";
		runningLanding = false;
		armedBlend = 0;
		phase =
			idle =
			age =
			air =
			landing =
			fade =
			visualSpeed =
			lean =
			bank =
			yaw =
			lastSpeed =
				0;
	}
	function step(p, dt, alpha, c) {
		if (!dt && state) return state;
		if(state)distribute(0,true);
        const first = !state,
			speed = p.speed;
		if (first) {
			prev.copy(root.position);
			yaw = p.facing;
		}
		const distance = Math.hypot(
			root.position.x - prev.x,
			root.position.z - prev.z,
		);
		const moved = distance < 1 ? distance : 0;
		prev.copy(root.position);
		idle += dt;
 const intensity=stance.activity(c,dt)
 root.userData.readiness=intensity
		if (p.ground) {
			if (air > 0.105) {
				landing = 0.215;
				runningLanding = speed > 0.85;
				// Touch down with the nearer lead foot and immediately resume travel.
				if (runningLanding) phase = phase > 0.25 && phase < 0.75 ? 0.45 : 0.95;
			}
			air = 0;
		} else air += dt;
		landing = Math.max(0, landing - dt);
		const airborne = !p.ground && (p.vy > 1 || air > 0.055);
		let next = "gait";
		if (!c.health) next = "Defeat";
		else if (c.equip) next = c.armed ? "Sheathe" : "Draw";
		else if (p.roll) next = c.armed ? "ArmedRoll" : "Dodge";
		else if (c.attack) next = combatClips[c.attack];
		else if (c.hurt || c.broken) next = c.armed ? "Stagger" : "Hit";
		else if (c.guard||c.parry) next = c.impact ? "GuardImpact" : "RaisedGuard";
		else if (airborne) next = air < 0.13 && p.vy > 0 ? "Takeoff" : "Airborne";
		else if (landing && !runningLanding) next = "Landing";
		const changed = next !== state,
			combat =
				combatPose.has(next) || !!c.attack || c.guard || c.hurt || c.broken;
		if (changed) {
			for (const { b, fromP, fromQ } of bones) {
				fromP.copy(b.position);
				fromQ.copy(b.quaternion);
			}
			fade = first
				? 0
				: combat
					? c.attack
						? 0.085
						: 0.075
					: next === "gait"
						? landing
							? 0.10
							: state==="Drive"?.225:state==="ArmedRoll"||state==="Dodge"?.145:
                              fitted && (state==="CutIn"||state==="CutOut"||state==="Overhead")?.18:.135
						: next === "Landing"
							? 0.095
							: next === "Dodge"
								? 0.046
								: 0.06;
			age = 0;
		}
		if (!first) restore();
		if (changed && next === "gait") {
			actor.reset();
			for (const n of [...cycleNames, "ArmedReady", "ArmedRun"])
				actions[n].reset().setEffectiveWeight(0).play();
		}
		if (changed && next !== "gait") legs.reset();
		age += dt;
		armedBlend = T.MathUtils.damp(armedBlend, Number(c.armed), 22, dt);
		const turn = angle(p.facing - yaw);
		const turnStep = combat
			? c.attack && c.age < 5
				? clamp(turn, -dt * 30, dt * 30)
				: turn
			: clamp(turn * (1 - Math.exp(-27 * dt)), -dt * 14, dt * 14);
		yaw += turnStep;
		model.rotation.y = yaw;
		const accel = dt > 0 ? clamp((speed - lastSpeed) / dt, -22, 22) : 0;
		lastSpeed = speed;
		lean = T.MathUtils.damp(lean, clamp(-accel * 0.006, -0.105, 0.095), 14, dt);
		bank = T.MathUtils.damp(
			bank,
			clamp((turnStep / Math.max(dt, 0.001)) * 0.024, -0.15, 0.15) *
				Math.min(1, speed / 2),
			10,
			dt,
		);
		visualSpeed = T.MathUtils.damp(visualSpeed, speed, 26, dt);
		if (visualSpeed < 0.015) visualSpeed = 0;
		let gait;
		if (next === "gait") {
			// Advance by interpolated world travel, not the most recent tick multiplied by frame time.
			gait = advanceGait(phase, visualSpeed, moved, durations, contacts);
			phase = gait.phase;
			for (const n of cycleNames) {
				actions[n].time = n === "Idle" ? idle % durations.Idle : gait.time[n];
				actions[n].setEffectiveWeight(gait.weights[n] * (1 - armedBlend));
			}
			const moving=gait.weights.Run+gait.weights.Sprint+.41*gait.weights.Walk;
			actions.ArmedReady.time = idle % actions.ArmedReady.getClip().duration;
			actions.ArmedReady.setEffectiveWeight(armedBlend * (1 - moving));
			actions.ArmedRun.time =
				((phase + contacts.Run + 1) % 1) * actions.ArmedRun.getClip().duration;
			actions.ArmedRun.setEffectiveWeight(armedBlend * moving);
			mixer.update(0);
		} else {
			let t = age;
			if (c.equip) t = (26 - c.equip + alpha) / 60;
			else if (c.attack) t = Math.max(0, c.age - 1 + alpha) / 60;
			else if (next === "Stagger")
				t = c.broken ? age : (14 - c.hurt + alpha) / 35;
			else if (next === "GuardImpact") t = (12 - c.impact + alpha) / 30;
			else if (p.roll){
 // Spend more of the same 30 simulation ticks in the inverted section.
 const u=clamp((30-p.roll+alpha)/30,0,1)
 t=(u+.028*Math.sin(2*Math.PI*u))*.5
 }
			else if (next === "Airborne")
				t =
					clamp((7.5 - p.vy) / 15, 0, 1) * actions.Airborne.getClip().duration;
			actor.play(next, t, 0);
		}
		for (const { b, p: pos, q } of bones) {
			pos.copy(b.position);
			q.copy(b.quaternion);
		}
		if (gait) {
			stance.apply(idle,phase,armedBlend,gait)
 const impact = runningLanding ? Math.sin((Math.PI * landing) / .215) : 0;
			upper.rotateX(lean - 0.09 * impact);
			upper.rotateZ(bank);
			upper.rotateY(clamp(turn * 0.21, -0.22, 0.22));
			head.rotateY(clamp(turn * 0.18, -0.16, 0.16));
			legs.apply(
				phase,
				gait.weights,
				gait.stride,
				Math.abs(lean) * 0.17 + 0.058 * impact,
				visualSpeed,armedBlend,intensity,
        c.targeting&&speed>.15?(p.vx*Math.cos(yaw)-p.vz*Math.sin(yaw))/Math.max(.15,Math.hypot(p.vx,p.vz)):0,
        c.targeting&&speed>.15?-(p.vx*Math.sin(yaw)+p.vz*Math.cos(yaw))/Math.max(.15,Math.hypot(p.vx,p.vz)):1,
			);
		}
		if (p.roll) {
 const tuck=Math.sin(Math.PI*p.roll/30)
 model.getObjectByName('Hips').position.y+=.041*tuck*tuck
 }
 if(fitted){
            // Secondary response follows the mixer without moving the weapon chain.
            const pulse=c.attack ? Math.sin(Math.PI*T.MathUtils.clamp(c.age/actions[next].getClip().duration/60,0,1)):0;
            const across=next==='CutIn'?1:next==='CutOut'?-1:0;
            follow=T.MathUtils.damp(follow,across*pulse,15,dt);
            head.rotateY(-.076*follow);
            head.rotateX((c.guard?.038:0)+.026*pulse);
            const turnSpeed=turnStep/Math.max(dt,.001);
            clothYaw=T.MathUtils.damp(clothYaw,clamp(-turnSpeed*.027-.19*follow,-.29,.29),8,dt);
            const rollLift=p.roll ? Math.sin(Math.PI*p.roll/30):0;
            clothLift=T.MathUtils.damp(clothLift,clamp(visualSpeed*.014+.086*pulse+.72*rollLift,0,.93),12,dt);
            mantle.rotateY(.32*clothYaw);
            hem.rotateY(clothYaw);
            hem.rotateX(-clothLift);
        }
 if (c.attack) {
 // Sample the same terrain angle as simulation during the active pass.
			axis
				.set(1, 0, 0)
				.applyQuaternion(inverse.copy(upper.parent.quaternion).invert());
			upper.quaternion.premultiply(pitchOffset.setFromAxisAngle(axis, c.pitch));
		}
		if(fitted && c.attack){
    const def=attacks[c.attack],end=def.windup+def.active
    // Leave the active swing and its last interpolated segment completely intact.
    const u=T.MathUtils.smootherstep(c.age-1+alpha,end,end+Math.min(12,def.recovery-2))
    if(u>0)stance.recover(u)
 }
 if(next==="Drive"&&c.age>=33){
 // Follow-through remains outside the active interval. Start the visual settle into ready.
 model.getObjectByName("Hips").position.y+=.047*T.MathUtils.smoothstep(c.age,33,41)
 }
 if (fade > 0 && age < fade) {
			const u = fitted && !c.attack ? T.MathUtils.smootherstep(age,0,fade) : T.MathUtils.smoothstep(age, 0, fade);
			for (const { b, fromP, fromQ } of bones) {
				b.position.lerp(fromP, 1 - u);
				b.quaternion.slerp(fromQ, 1 - u);
			}
		}
		if (p.ground && (c.attack || c.guard || c.broken)) legs.conform();
		survival.apply(c,dt)
        const gripProgress=c.equip ? (26-c.equip+alpha)/26 : 0;
        const grip=c.equip ? T.MathUtils.smoothstep(c.armed?1-gripProgress:gripProgress,.34,.58) : Number(c.armed);
        distribute(grip);
        state = next;
		root.userData.clip =
			next === "gait" && c.armed
				? visualSpeed > 0.15
					? visualSpeed<2?"ArmedWalk":"ArmedRun"
					: "ArmedReady"
				: next;
		root.userData.animation =
			landing && next === "gait"
				? "landing"
				: next === "gait"
					? visualSpeed < 0.15
						? "Idle"
						: visualSpeed < 2
							? "Walk"
							: visualSpeed < 5
								? "Run"
								: "Sprint"
					: next.toLowerCase();
		return next;
	}
	return { step, reset,close:survival.close };
}
