import type { Graph } from "./dialogue.ts";
import type { Definition } from "./routine.ts";

const standIn = { model: "rookie", clips: { idle: "Idle", walk: "Walk" } };
export const village: Definition[] = [
	{
		...standIn,
		id: "elin",
		name: "Elin",
		role: "guide",
		profession: "Waykeeper",
		tint: 0xffda98,
		spawn: { x: -1.25, z: 21.65, yaw: -2.65 },
		radius: 3.1,
		routine: "idle",
		dialogue: "crossroads",
	},
	{
		...standIn,
		id: "orin",
		name: "Orin",
		role: "messenger",
		profession: "Village courier",
		tint: 0xa8cffc,
		spawn: { x: 1.65, z: 22, yaw: 0 },
		radius: 2.8,
		routine: "patrol",
		waypoints: [
			{ x: 1.65, z: 14 },
			{ x: 1.65, z: 22 },
		],
		dialogue: "post",
	},
	{
		...standIn,
		id: "maud",
		name: "Maud",
		role: "artisan",
		profession: "Stonecarver",
		tint: 0xf5a596,
		spawn: { x: -1.55, z: 12.9, yaw: -2.5 },
		radius: 2.8,
		routine: "idle",
		dialogue: "stones",
	},
];
const leave = { text: "Farewell.", next: null };
export const graphs: Record<string, Graph> = {
	crossroads: {
		start: {
			line: "You’ve reached Alderfall. Looking for the old court, or a dry way across the river?",
			replies: [
				{ text: "Where’s the old court?", next: "court" },
				{ text: "How do I cross the river?", next: "river" },
				{
					text: "Who carved the arches?",
					next: "carver",
					when: { type: "heard", node: "court" },
				},
				leave,
			],
		},
		court: {
			line: "Follow this lane north. When the roofs give way to broken arches, look for a little wren cut into the stone.",
			replies: [
				{ text: "Tell me about the wren.", next: "carver" },
				{ text: "I have another question.", next: "start" },
				leave,
			],
		},
		carver: {
			line: "Maud’s family cut those stones. Each mason left a mark. Hers is the wren. You’ll find her up this lane.",
			replies: [{ text: "Back to the roads.", next: "start" }, leave],
		},
		river: {
			line: "Take the road south and turn west at the last houses. The planks at Crowbridge are sound, even after the rains.",
			replies: [{ text: "What about the court?", next: "court" }, leave],
		},
	},
	post: {
		start: {
			line: "A letter for every house, and the one I need has no number. Do you know these lanes?",
			replies: [
				{ text: "I’m new here.", next: "tip" },
				{ text: "I’ll let you get on.", next: null },
			],
		},
		tip: {
			line: "Look at the lintels. Folks here know a house by the bird carved above its door.",
			replies: [leave],
		},
	},
	stones: {
		start: {
			line: "Hear that ring? Good stone sings before it splits.",
			replies: [{ text: "What are you carving?", next: "mark" }, leave],
		},
		mark: {
			line: "A wren, small enough to sit in the palm of your hand. My father taught me to cut the feathers first.",
			replies: [leave],
		},
	},
};
