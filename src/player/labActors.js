import {fitPalm} from './palm.js'
import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { characters } from "../world/assets.js";
import { height } from "../world/land.ts";
import { useGame } from "../core/state";
import { phase } from "../combat/rules.ts";
import { movement } from "./movement.js";
import { visualSwordTrail } from "./adapter.mjs";
import { bindReleasedSword } from "./released-socket.mjs";

const vec = new T.Vector3();
// Three walks invisible children during scene.updateMatrixWorld. Poses are
// sampled again on visibility entry, so skip dormant skeleton subtrees.
class ActorRoot extends T.Group {
 updateMatrixWorld(force){
   if(this.visible)super.updateMatrixWorld(force)
 }
}
export function actor(kind) {
	const source = characters[kind],
		root = new ActorRoot(),
		model = clone(source.scene),
		parts = [];
	root.add(model);
	let skeleton;
	model.traverse((o) => {
		if (!o.isSkinnedMesh) return;
		if (skeleton) {
			o.skeleton.dispose();
			o.skeleton = skeleton;
		} else skeleton = o.skeleton;
		parts.push(o);
		o.frustumCulled = false;
	});
	const mixer = new T.AnimationMixer(model),
		actions = Object.fromEntries(
			source.animations.map((c) => [c.name, mixer.clipAction(c)]),
		);
	const adaptiveHero = kind === "hero" && !!model.getObjectByName("Chest");
	let tier = "",
		active = "";
	function lod(distance) {
		const q = useGame.getState().quality;
		let t = tier || "Medium";
        if(kind==="horse"){
            const near=q==="Low"?3.55:q==="Medium"?5.25:10
            const far=q==="Low"?5.1:q==="Medium"?13:24
            t=distance<near?"High":distance>far?"Low":"Medium"
        } else if (adaptiveHero && q === "Low") {
            // Camera distance includes height. Use a narrower return band
            // so a fast zoom or a cut cannot strand a distant mesh up close.
            const near = tier === "High" ? 3.8 : 3.26;
            const far = tier === "Low" ? 5.54 : 6.03;
            t = distance < near ? "High" : distance > far ? "Low" : "Medium";
        } else {
            const near = q === "Low" ? 4 : 8;
            const far = q === "Low" ? 10 : 18;
            if (distance < near - 0.6) t = "High";
            else if (distance > far + 1) t = "Low";
            else if (distance > near + 0.6 && distance < far - 1) t = "Medium";
        }
        if (t !== tier) {
			tier = t;
			for (const o of parts) o.visible = o.name.endsWith("_" + t);
		}
		root.userData.lod = t;
	}
	function play(n, time, dt) {
		if (active !== n) {
			mixer.stopAllAction();
			actions[n].reset().play();
			active = n;
		}
		actions[n].time = Math.min(time, actions[n].getClip().duration - 0.000001);
		mixer.update(dt);
	}
	function reset() {
		active = "";
		mixer.stopAllAction();
	}
	return {
		root,
		model,
		parts,
		mixer,
		actions,
		lod,
		play,
		reset,
		clearActive() {
			active = "";
		},
		close() {
			reset();
			mixer.uncacheRoot(model);
			skeleton.dispose();
		},
	};
}
export function labHero(support) {
	const a = actor("hero"),
		{ root } = a;
	root.name = "Player";
	root.userData.model = "swordsman";
	const motion = movement(a, support,characters.HunterOak?.animations.find(clip=>clip.name==="Seated")),
		release = bindReleasedSword(root), palm=fitPalm(root);
	const trailGeo = new T.BufferGeometry(),
		buffer = new Float32Array(18);
	trailGeo.setAttribute("position", new T.BufferAttribute(buffer, 3));
	const trail = new T.Mesh(
		trailGeo,
		new T.MeshBasicMaterial({
			color: 0xf7d8a9,
			transparent: true,
			opacity: 0.45,
			side: T.DoubleSide,
			depthWrite: false,
		}),
	);
	trail.name = "Sword trail";
	trail.frustumCulled = false;
	root.add(trail);
	const base = new T.Vector3(),
		tip = new T.Vector3(),
		prevB = new T.Vector3(),
		prevT = new T.Vector3();
	let posed=false, tracing = false;
	let lastSwing = 0;
	function pose(p, dt, alpha, c) {
		if(dt===0 && posed)return
        palm.restore();
        posed=true;const n = motion.step(p, dt, alpha, c);
		root.updateMatrixWorld(true);
		if (c.equip) release(n, 26 - c.equip + alpha);
		else if (c.armed) release("Draw", 26);
		palm.apply(c,alpha,dt);
        const active = c.attack && phase(c.attack, c.age) === "active";
		const on = visualSwordTrail(root, base, tip, !!active);
		trail.visible = on && tracing && lastSwing === c.swings;
		lastSwing = c.swings;
		if (on) {
			for (const [i, v] of [prevB, prevT, tip, prevB, tip, base].entries()) {
				vec.copy(v);
				root.worldToLocal(vec);
				vec.toArray(buffer, i * 3);
			}
			trailGeo.attributes.position.needsUpdate = true;
			prevB.copy(base);
			prevT.copy(tip);
		}
		tracing = on;
	}
	return {
		...a,
		pose,
		reset() {
			posed=false;palm.restore();motion.reset();
			tracing = false;
			trail.visible = false;
		},
		close() {
			motion.close();
			a.close();
			trailGeo.dispose();
			trail.material.dispose();
		},
	};
}
let lifts;
export function labWolf() {
	const a = actor("wolf"),
		root = a.root;
	root.name = "Forest Wolf";
    const coat=a.parts[0].material.clone()
    const base=coat.color.clone()
    for(const part of a.parts)part.material=coat
	const up = new T.Vector3(0, 1, 0),
		groundNormal = new T.Vector3(),
		tilt = new T.Quaternion();
	if (!lifts) {
		lifts = {};
		const mesh = a.parts.find((o) => o.name.endsWith("_Low"));
		for (const n of ["Idle","Walk","Run","Alert","Hit","Recovery","Anticipation", "LungeBite", "Defeat"]) {
			const act = a.actions[n],
				d = act.getClip().duration,
				table = [];
			for (let i = 0; i <= 24; i++) {
				a.play(n, (d * i) / 24, 0);
				root.updateMatrixWorld(true);
				mesh.skeleton.update();
				let min = Infinity;
				for (let v = 0; v < mesh.geometry.attributes.position.count; v++)
					min = Math.min(min, mesh.getVertexPosition(v, vec).y);
				// Do not truncate the authored defeat correction. Negative offsets are
                // limited to mobile poses. Keep a small margin for uneven ground.
                const falling = n==='Defeat'||n==='LungeBite'||n==='Anticipation'
                table.push(Math.max(-min,falling?0:-.009)+.0025);
			}
			lifts[n] = table;
		}
		a.reset();
	}
	let prior,current,blend=1,heading,lift=0
 return {
 ...a,
 reset(){a.reset();prior=current=heading=undefined;blend=1;lift=0},
 close(){coat.dispose();a.close()},
    pose(w, dt) {
      coat.color.copy(base)
      coat.color.g*=1-w.hurt*.055
      coat.color.b*=1-w.hurt*.055
			const n =
				w.mode === "defeat"
					? "Defeat"
					: w.hurt
						? "Hit"
						: {
								idle: "Idle",
                                roam: "Walk",
								investigate: "Alert",
								pursue: "Run",
								return: "Walk",
								anticipation: "Anticipation",
								lunge: "LungeBite",
								recovery: "Recovery",
							}[w.mode];
			const duration = a.actions[n].getClip().duration;
			const tick = w.tick;
			const t =
				w.hurt && n === "Hit"
					? (12 - w.hurt) / 60
					: w.mode === "anticipation"
						? (tick / 45) * duration
						: w.mode === "lunge"
							? (tick / 18) * duration
							: w.mode === "recovery"
								? (tick / 55) * duration
								: n==="Walk" ? (w.distance/1.05)%duration : ["Run", "Walk", "Idle"].includes(n)
									? (tick / 60) % duration
									: tick / 60;
			const f = Math.min(24, Math.max(0,(24*t)/duration)),
				tab = lifts[n];
			const correction = tab
				? T.MathUtils.lerp(tab[Math.floor(f)], tab[Math.ceil(f)], f % 1)
				: 0;
			const passive=n==="Walk"||n==="Idle"
 lift=passive&&current?T.MathUtils.damp(lift,correction,28,dt):correction
 root.position.set(w.x,height(w.x,w.z)+lift,w.z);
			// Estimate a support plane across the paw span. Only the visual root tilts.
			const sx = T.MathUtils.clamp(
				height(w.x - 0.5, w.z) - height(w.x + 0.5, w.z),
				-0.5,
				0.5,
			);
			const sz = T.MathUtils.clamp(
				height(w.x, w.z - 0.5) - height(w.x, w.z + 0.5),
				-0.5,
				0.5,
			);
			groundNormal.set(sx, 1, sz).normalize();
			tilt.setFromUnitVectors(up, groundNormal);
			heading=heading===undefined||!passive?w.yaw:heading+Math.atan2(Math.sin(w.yaw-heading),Math.cos(w.yaw-heading))*(1-Math.exp(-dt*21))
 root.quaternion.setFromAxisAngle(up,heading).premultiply(tilt)
 // Sample attack poses on the exact combat tick. Only locomotion fades in.
 const incoming=a.actions[n]
 if(incoming!==current){
 prior?.stop();prior=current;current=incoming;current.reset().play()
 blend=prior&&passive?0:1
 }
 blend=Math.min(1,blend+dt/.19)
 const mix=blend*blend*(3-2*blend)
 current.setEffectiveWeight(mix)
 current.time=Math.min(t,duration-.000001)
 if(prior){prior.setEffectiveWeight(1-mix);if(blend===1){prior.stop();prior=undefined}}
 a.mixer.update(0)
			Object.assign(root.userData, {
				state: w.mode,
				health: w.health,
				animation: n,
				groundLift: correction,
			});
		},
	};
}
