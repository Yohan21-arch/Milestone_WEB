import {sites} from '../lore/sites.ts'
import {sessionLore} from '../lore/discovery.ts'
import {atlasPercent,limit} from '../world/bounds.ts';
import { Reader } from "./Reader";
import { Dialogue } from "./Dialogue";
import {places} from '../world/region.js';
import { useEffect, useRef } from "react";
import { useGame, pause, presets, type Quality } from "../core/state";

function Crest() {
	return (
		<svg viewBox="0 0 80 96" aria-hidden="true" className="crest">
			<path
				fill="#18272b"
				stroke="#bb9456"
				strokeWidth="2"
				d="M4 16 40 4 76 16 72 58 Q68 75 40 92 Q12 75 8 58Z"
			/>
			<path
				fill="#164047"
				stroke="#ebc581"
				d="M10 21 40 11 70 21 66 55 Q65 69 40 85 Q15 69 14 55Z"
			/>
			<path
				fill="#ffe4a1"
				d="m40 18 5 6-3 5v10l15-4-4 7-10 2 2 6-5 26-5-26 2-6-10-2-4-7 15 4V29l-3-5Z"
			/>
			<path fill="#ad773c" d="M40 44v32l5-26Z" />
			<path
				fill="none"
				stroke="#ebc581"
				d="m20 43 3 14 11 11m26-25-3 14-11 11M18 51l6 8 2-10m36 2-6 8-2-10"
			/>
			<path fill="#ebc581" d="m22 23 2 4-2 4-2-4Zm36 0 2 4-2 4-2-4Z" />
		</svg>
	);
}
function Potion(){
 const count=useGame(s=>s.potions),remaining=useGame(s=>s.drinkProgress)
 return <output className="potion" aria-label="Health potions">
 {useGame(s=>s.combatState!=="Riding")&&<kbd>H</kbd>}
 <svg viewBox="0 0 20 23" width="16" height="19" aria-hidden="true">
 <path d="M7 3h6v4c0 2 5 3 5 8s-3 7-8 7-8-2-8-7 5-6 5-8Z" fill="#551d23" stroke="#e5c18a" />
 <path d="M4 13q3-2 6 0t6 0q2 7-6 7t-6-7" fill="#e34d49"/><path d="M6 2h8" stroke="#ffdc96" strokeWidth="3" />
 </svg>
 <span>{remaining?"Drinking…":"Potions"}</span><b>{count}</b>
 {remaining>0&&<i style={{width:(100-remaining)+"%"}}/>}
 </output>
}
function Vitals() {
	const stamina = useGame((s) => s.stamina),
		health = useGame((s) => s.health);
	return (
		<section className="vitals">
			<Crest />
			<div>
				<strong>
					Rookie <span> / </span> Swordsman
				</strong>
				{(["Health", "Stamina"] as const).map((name, i) => {
					const value = i ? stamina : health;
					return (
						<div key={name} className={`bar ${name}`}>
							<meter aria-label={name} min="0" max="100" value={value} />
							<i style={{ width: `${value}%` }} />
							<b>{name}</b>
							<b>{value} / 100</b>
						</div>
					);
				})}
        <Potion/>
			</div>
		</section>
	);
}
const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
function Compass() {
	const degrees = useGame((s) => s.heading);
	const start = Math.floor(degrees / 5);
	return (
		<div className="compass" aria-hidden="true">
			<div>
				{Array.from({ length: 27 }, (_, i) => {
					const tick = start + i - 13;
					return (
						<span
							key={tick}
							style={{ left: `${50 + (5 * tick - degrees) * 0.79}%` }}
						>
							{tick % 9 === 0
								? directions[(((tick / 9) % 8) + 8) % 8]
								: tick % 3 === 0
									? "│"
									: "·"}
						</span>
					);
				})}
			</div>
			◆
		</div>
	);
}
const mountedHelp = [["T","Dismount at rest"],["W A S D","Trot"],["C","Hold to walk"],["L CTRL + C","Canter"],["L CTRL","Gallop"],["M","Valley map"]]
const help = [
	["T", "Talk / Read / Rest / Mount"],
	["M","Valley map"],
 ["W A S D", "Move"],
	["C", "Hold to walk"],
	["L CTRL", "Hold to sprint"],
	["SPACE", "Jump"],
	["L SHIFT", "Dodge roll"],
	["X", "Draw / sheathe"],
	["LMB", "Strike · click again to chain"],
	["Q / E", "Interrupt / overhead"],
	["RMB", "Tap to parry · hold to block"],
 ["F", "Hold to block"],
 ["H", "Health potion"],
	["L", "Lock / release enemy"],
];
function Settings() {
	const s = useGame();
	const dialog = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		dialog.current?.showModal();
	}, []);
	return (
		<dialog
			ref={dialog}
			aria-label="Game paused"
			onCancel={(e) => {
				e.preventDefault();
				useGame.setState({ paused: false });
			}}
		>
			<header>◇ &nbsp; Alderfall Valley &nbsp; ◇</header>
			<h1>Game paused</h1>
			<div className="row">
				Graphics
				<div>
					{(Object.keys(presets) as Quality[]).map((q) => (
						<button
							key={q}
							type="button"
							aria-pressed={q === s.quality}
							onClick={() => useGame.setState({ quality: q })}
						>
							{q}
						</button>
					))}
				</div>
			</div>
			<div className="row">
        <span>World Time &nbsp; <time>{s.clock}</time></span>
        <button type="button" disabled={s.inCombat || !s.advanceTime} onClick={()=>s.advanceTime?.()}>
          Fast-forward 2 hours
        </button>
      </div>
      {s.inCombat && <small>Time is locked during combat.</small>}
      <label className="row">
        Mouse sensitivity{" "}
				<input
					type="range"
					min=".25"
					max="2.5"
					step=".05"
					value={s.sensitivity}
					onChange={(e) =>
						useGame.setState({ sensitivity: Number(e.target.value) })
					}
				/>
				<output>{s.sensitivity.toFixed(2)}×</output>
			</label>
			<label className="row">
				Show FPS{" "}
				<input
					type="checkbox"
					checked={s.showFPS}
					onChange={(e) => useGame.setState({ showFPS: e.target.checked })}
				/>
			</label>
			<label className="row">
				Controls guide{" "}
				<input
					type="checkbox"
					checked={s.help}
					onChange={(e) => useGame.setState({ help: e.target.checked })}
				/>
			</label>
			<p>
				Click for mouse look or drag with the middle button. Scroll to zoom.
        Hold Left Ctrl to sprint, tap Left Shift to roll. Right-click to parry or hold to block.
        H drinks a potion. T mounts or dismounts Basil at rest. G shows controls.
			</p>
			<footer>
				<button
					type="button"
					onClick={() =>
						useGame.setState({
							restart: s.restart + 1,
							paused: false,
							stamina: 100,
							health: 100,
						})
					}
				>
					Restart scene
				</button>
				<button
					type="button"
					className="primary"
					onClick={() => useGame.setState({ paused: false })}
				>
					Resume
				</button>
			</footer>
		</dialog>
	);
}
function EncounterHUD() {
	const state = useGame((s) => s.wolfMode),
        mode=state==="roam" ? "idle":state,
		hp = useGame((s) => s.wolfHealth),
		combat = useGame((s) => s.combatState);
	const cooldown=useGame(s=>s.parryCooldown)
 const gap = useGame((s) => s.gap),
		interrupt = useGame((s) => s.interrupt),
		feedback = useGame((s) => s.feedback);
	return (
		<aside>
			<header>{mode === "idle" ? "Objective" : "Forest Wolf"}</header>
			{mode === "idle" ? (
				<Guide/>
			) : mode === "defeat" ? (
				"Wolf defeated"
			) : (
				<>
					<meter aria-label="Wolf health" min="0" max="100" value={hp} />
					<small>
						{hp} / 100 · {mode === "anticipation" ? "Preparing to lunge" : mode}
					</small>
				</>
			)}
			<div className="combat-state">
				{{
					slash: "Crosscut",
					reverse: "Diagonal cut",
					finish: "Thrust",
					gap: "Overhead",
					interrupt: "Interrupt",
				}[combat] ?? combat}
			</div>
			{cooldown>0&&<small><kbd>RMB</kbd> Parry cooldown · {(cooldown/10).toFixed(1)}s</small>}
      {!["Sheathed","Drinking","Resting","Riding"].includes(combat) && (
				<small>
					<kbd>Q</kbd> Interrupt {interrupt ? `${interrupt}s` : "✓"} &nbsp;{" "}
					<kbd>E</kbd> Overhead {gap ? `${gap}s` : "✓"}
				</small>
			)}
			{feedback && <strong className="feedback">{feedback}</strong>}
		</aside>
	);
}
function Retry() {
	const health = useGame((s) => s.health);
	if (health) return null;
	return (
		<section className="defeat" aria-label="Defeat">
			<header>Alderfall Valley</header>
			<h1>You fell in battle</h1>
			<button
				className="primary"
				type="button"
				onClick={() =>
					useGame.setState((s) => ({
						restart: s.restart + 1,
						paused: false,
						health: 100,
					}))
				}
			>
				Retry encounter
			</button>
		</section>
	);
}
function Stats() {
	const fps = useGame((s) => s.fps),
		stats = useGame((s) => s.stats);
	return (
		<div className="stats">
			{fps || "–"} FPS {stats}
		</div>
	);
}
export function HUD() {
	const paused = useGame((s) => s.paused),
		locked = useGame((s) => s.locked),
		riding = useGame(s=>s.combatState==="Riding"),
        guide = useGame((s) => s.help),
		fps = useGame((s) => s.showFPS);
	return (
		<>
			<div className="hud">
				<Vitals />
				<Compass /><Atlas/>
				<button type="button" className="menu" onClick={pause}>
					<kbd>ESC</kbd> Settings
				</button>
				<EncounterHUD />
				{fps && <Stats />}
				{guide && (
					<section className="fieldHelp"><div className="controls">
						{(riding?mountedHelp:help).map(([key, label]) => (
							<div key={key}>
								<kbd>{key}</kbd>
								{label}
							</div>
						))}
					</div><div className="look">
						{locked ? "Mouse to look" : "Click or middle-drag to look"}{" "}
						&nbsp;·&nbsp; Scroll to zoom &nbsp;·&nbsp; <kbd>G</kbd> Hide
					</div></section>
				)}
			</div>
			<Dialogue />
			<Reader />
			{paused ? <Settings /> : <Retry />}
		</>
	);
}

function Guide(){
 const x=useGame(s=>s.mx),z=useGame(s=>s.mz)
 const near=places.map(([name,a,b])=>({name,d:Math.hypot(Number(a)-x,Number(b)-z),dir:directions[(8+Math.round(Math.atan2(Number(a)-x,z-Number(b))*4/Math.PI))%8]})).sort((a,b)=>a.d-b.d)
 const next=near[0].d<21?near[1]:near[0]; if(Math.max(Math.abs(x),Math.abs(z))>limit-12)return <div>Valley boundary · Turn inland</div>
 return <div>{next.name} · {Math.round(next.d)} m {next.dir}</div>
}
function Atlas(){
 const clock=useGame(s=>s.clock)
 const x=useGame(s=>s.mx),z=useGame(s=>s.mz),open=useGame(s=>s.atlas)
 return <><div className="atlasKey"><kbd>M</kbd> Valley map <time className="valleyTime">{clock}</time></div>{open&&<section className="atlas"><img src="/valley.png" alt="Alderfall Valley · 550 metres square"/>{sites.map(s=>sessionLore.has(s.lore)&&<span key={s.id} className="readSite" role="img" aria-label={s.name} title={s.name} style={{left:atlasPercent(s.x)+'%',top:atlasPercent(s.z)+'%'}}/>)}<i style={{left:atlasPercent(x)+'%',top:atlasPercent(z)+'%'}}/><footer>ALDERFALL VALLEY　 ·　 550 × 550 m　 ·　 M to close</footer></section>}</>
}
