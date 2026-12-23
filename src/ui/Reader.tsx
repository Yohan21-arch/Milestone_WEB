import { useEffect, useRef } from "react";
import { useGame } from "../core/state";
import { inscriptions } from "../lore/inscriptions";
import "./reader.css";

function ValleyMark() {
	return (
		<svg
			className="valley-mark"
			aria-hidden="true"
			viewBox="0 0 360 63"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.5"
			strokeLinejoin="round"
		>
			<path d="M0 48h97l21-8 26 4 36-32 23 24 17-8 30 18 16 2h94M69 52h59l26-4 20 3 31-6 50 7h37M137 56l29-1 16 4 16-5 20 1" />
			<path
				d="m151 43 29-31-5 17 8-4 13 12-11-6-3 7-9-4-11 7 8-10zm51 0 18-15-6 10 8-3 13 9"
				fill="currentColor"
				stroke="none"
			/>
			<circle cx="205" cy="16" r="9" fill="#a84d2a" stroke="none" />
			{[105, 129, 236, 255].map((x, i) => (
				<path
					key={x}
					transform={`translate(${x} 47) scale(${i % 2 ? 0.82 : 1})`}
					d="M0 2v-31l-6 13 4-1-7 10 5-1-7 7 11-2 10 2-7-7 5 1-6-10 4 1-6-13"
					fill="currentColor"
					stroke="none"
				/>
			))}
			<path d="m45 48 5-4 5 4-5 4zm260 0 5-4 5 4-5 4z" fill="currentColor" />
		</svg>
	);
}

export function Reader() {
	const reading = useGame((s) =>
		s.interaction?.type === "reading" ? s.interaction : null,
	);
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const el = ref.current;
		if (!reading || !el) return;
		if (!el.open) el.showModal();
		el.querySelector("article")?.focus({ preventScroll: true });
		return () => el.close();
	}, [reading]);
	if (!reading) return null;
	const { site, cancel } = reading;
	const entry = inscriptions[site.lore];
	return (
		<dialog
			className="folio"
			ref={ref}
			aria-labelledby="lore-title"
			onCancel={(e) => {
				e.preventDefault();
				cancel();
			}}
		>
			<article tabIndex={-1}>
				<ValleyMark />
				<div className="origin">{site.name}</div>
				<h2 id="lore-title">{entry.title}</h2>
				<div className="rule" aria-hidden="true">
					◆
				</div>
				{entry.text.split("\n\n").map((line) => (
					<p key={line}>{line}</p>
				))}
			</article>
			<div className="folio-foot">
				<span>Recorded on the valley map</span>
				<button type="button" onClick={cancel}>
					Close <kbd>Esc</kbd>
				</button>
			</div>
		</dialog>
	);
}
