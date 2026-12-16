import { useEffect, useRef } from "react";
import { useGame } from "../core/state";
import "./dialogue.css";

export function Dialogue() {
	const current = useGame((s) =>
		s.interaction?.type === "talk" ? s.interaction : null,
	);
	const prompt = useGame((s) => s.prompt);
	const panel = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		if (!current) return;
		const dialog = panel.current;
		if (!dialog) return;
		if (!dialog.open) dialog.showModal();
		dialog
			.querySelector<HTMLButtonElement>(".responses button")
			?.focus({ preventScroll: true });
	}, [current]);
	if (!current)
		return prompt ? (
			<div className="talk-prompt">
				<kbd>T</kbd> {prompt}
			</div>
		) : null;
	const { name, profession, page, choose, cancel } = current;
	return (
		<dialog
			ref={panel}
			className="conversation"
			data-side={current.speakerX < 0 ? "right" : "left"}
			aria-labelledby="speaker"
			aria-describedby="speech"
			onCancel={(e) => {
				e.preventDefault();
				cancel();
			}}
			onKeyDown={(e) => {
				if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
				e.preventDefault();
				const buttons = Array.from(
					e.currentTarget.querySelectorAll<HTMLButtonElement>(
						".responses button",
					),
				);
				const index = buttons.findIndex((b) => b === document.activeElement);
				buttons[
					(index + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) %
						buttons.length
				].focus();
			}}
		>
			<div className="speaker-row">
				<div>
					<h2 id="speaker">{name}</h2>
					<span>{profession}</span>
				</div>
				<button type="button" className="leave" onClick={cancel}>
					Close <kbd>Esc</kbd>
				</button>
			</div>
			<p id="speech" aria-live="polite">
				{page.line}
			</p>
			<div className="responses" key={page.id}>
				{page.replies.map((r, i) => (
					<button
						type="button"
						key={r.text}
						onClick={(e) => {
							if (e.detail < 2) choose(i);
						}}
					>
						<kbd>{i + 1}</kbd>
						{r.text}
					</button>
				))}
			</div>
		</dialog>
	);
}
