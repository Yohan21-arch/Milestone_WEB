import type { Graph } from "./dialogue.ts";
import type { Definition } from "./routine.ts";

const standIn = { clips: { idle: "Idle", walk: "Walk" } };
export const village: Definition[] = [
	{
		...standIn,
		id: "elin",
		name: "Elin",
		model: "Elin",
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
		model: "Orin",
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
		model: "Maud",
		role: "artisan",
		profession: "Stonecarver",
		tint: 0xf5a596,
		spawn: { x: -1.55, z: 12.9, yaw: -2.5 },
		radius: 2.8,
		routine: "idle",
		dialogue: "stones",
	},
	{
		...standIn,
		id: "bram",
		name: "Bram",
		model: "Bram",
		role: "local",
		profession: "Miller",
		tint: 0xffffff,
		spawn: { x: 1.45, z: 10.8, yaw: 2.7 },
		radius: 3.2,
		routine: "idle",
		dialogue: "mill",
	},
];
const leave = { text: "Farewell.", next: null };
export const graphs: Record<string, Graph> = {
	mill: {
		start: {
			line: "Can you smell the barley? The mill wheel has been turning since dawn.",
			replies: [leave],
		},
	},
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

// Fixed homes in metres, with optional short out-and-back routes.
type Home = [
	string,
	string,
	string,
	number,
	number,
	number,
	string,
	number?,
	number?,
];
const homes: Home[] = [
	[
		"Tessa",
		"Heather",
		"Weaver",
		-1.55,
		3.8,
		-1.4,
		"The morning sun is best for sorting the dyed wool.",
	],
	[
		"Alden",
		"Reed",
		"Carter",
		1.7,
		-2.6,
		1.5,
		"I've a cartload of stone due at the court.",
		1.7,
		4.5,
	],
	[
		"Rose",
		"Rose",
		"Baker",
		-2.55,
		33.8,
		-1.2,
		"The loaves on the sill are still too hot to cut.",
	],
	[
		"Edric",
		"Ash",
		"Cooper",
		3.8,
		35.1,
		1.7,
		"I soak the hoops before I fit them.",
	],
	[
		"Jory",
		"Flax",
		"Drover",
		11,
		44.8,
		-1.5,
		"The herd's already out on the east pasture.",
		16,
		43.2,
	],
	[
		"Anwen",
		"Mist",
		"Dyer",
		20.8,
		36,
		2.8,
		"A little madder goes a long way in this water.",
	],
	[
		"Merrin",
		"Rose",
		"Potter",
		-17.6,
		47.1,
		2.86,
		"Mind the little cups. They've only just come out of the kiln.",
	],
	[
		"Willem",
		"Orin",
		"Joiner",
		-29,
		51,
		0.2,
		"Oak for the posts, ash for the handles.",
	],
	[
		"Elsa",
		"Elin",
		"Spinner",
		-33,
		51.6,
		1.7,
		"I can spin a whole fleece before the river fog lifts.",
		-39,
		49.8,
	],
	[
		"Bryn",
		"Bram",
		"Shepherd",
		-56,
		55,
		-1.8,
		"There's a ewe with a red cord about her neck. Always the first over the stile.",
		-62,
		57,
	],
	[
		"Nell",
		"Fern",
		"Herbalist",
		-86.6,
		63.4,
		1.42,
		"The meadowsweet grows thick on the bank here.",
	],
	[
		"Giles",
		"Slate",
		"Ferryman",
		-97.5,
		64,
		-1.7,
		"The bridge is quicker, but there's more to see by boat.",
	],
	[
		"Hilda",
		"Heather",
		"Washerwoman",
		-135,
		64,
		1.6,
		"The river dropped a handspan overnight.",
		-141,
		63,
	],
	[
		"Lewin",
		"Ash",
		"Tanner",
		-155,
		61,
		2.7,
		"I hang the hides in the shade of the eaves.",
	],
	[
		"Beth",
		"Maud",
		"Seamstress",
		-166.3,
		62.5,
		0,
		"A fine stitch keeps the wind out.",
	],
	[
		"Rowan",
		"Reed",
		"Fishmonger",
		-162,
		67.1,
		0,
		"I was down by the water long before sunrise.",
	],
	[
		"Ada",
		"Mist",
		"Gardener",
		-171.5,
		67.5,
		-1.65,
		"The beans have climbed higher than the fence.",
	],
	[
		"Piers",
		"Flax",
		"Porter",
		-166.4,
		72.3,
		0.3,
		"There's a heavy load bound for the western lane.",
		-168.4,
		78,
	],
	[
		"Marta",
		"Fern",
		"Forager",
		-21,
		77,
		-0.84,
		"I keep a strip of dry linen in the basket for the berries.",
		-22.8,
		84.8,
	],
	[
		"Oswin",
		"Slate",
		"Traveller",
		-41,
		112,
		0.62,
		"The tents are just beyond the next bend.",
	],
	[
		"Freya",
		"Elin",
		"Beekeeper",
		53.4,
		45.3,
		2.7,
		"You can smell the heather in this year's honey.",
		48,
		44,
	],
	[
		"Ewan",
		"Ash",
		"Woodworker",
		64,
		12.4,
		-1.8,
		"The sound of that stream carries a long way.",
	],
	[
		"Isla",
		"Rose",
		"Pilgrim",
		-30.6,
		-28,
		2.1,
		"From here you can see the old arches against the sky.",
	],
	[
		"Ralf",
		"Bram",
		"Mason",
		57,
		-156,
		2.9,
		"They used to carry all that stone up here by sled.",
	],
	[
		"Hal",
		"HunterOak",
		"Hunter",
		-58.48,
		153.45,
		-2.85,
		"I've walked since first light. It's good to be off my feet.",
	],
	[
		"Ivo",
		"HunterAsh",
		"Hunter",
		-56.65,
		154.12,
		2.26,
		"Come warm yourself. The fire has a little life in it yet.",
	],
];
for (const [name, model, profession, x, z, yaw, line, tx, tz] of homes) {
	const id = name.toLowerCase();
	graphs[id] = { start: { line, replies: [leave] } };
	const waypoints =
		tx == null || tz == null
			? undefined
			: [
					{ x: tx, z: tz },
					{ x, z },
				];
	village.push({
		...standIn,
		name,
		model,
		profession,
		id,
		spawn: { x, z, yaw },
		waypoints,
		seated: profession === "Hunter",
		role: profession === "Hunter" ? "hunter" : "local",
		dialogue: id,
		radius: 2.8,
		routine: waypoints ? "patrol" : "idle",
		tint: 0xffffff,
	});
}

const back = [{ text: "Back", next: "start" }, leave];
graphs.warden = {
	start: {
		line: "Alderfall • Warden’s headquarters",
		replies: [
			{ text: "The Warden’s responsibilities", next: "duties" },
			{ text: "Alderfall Valley", next: "valley" },
			{ text: "Monster hunting", next: "hunt" },
			leave,
		],
	},
	duties: {
		line: "Village watch · Road patrols · Reports of dangerous wildlife",
		replies: back,
	},
	valley: {
		line: "The Old Court lies north of Alderfall. The western road leads through Crowbridge to Reedbank.",
		replies: back,
	},
	hunt: {
		line: "Forest wolf sightings · Hartwood and Redwood Hunt. Hunters’ camp · South of the village.",
		replies: back,
	},
};
const jobs: Record<string, [string, string, string]> = {
	bram: ["Warden", "Warden", ""],
	edric: ["Smith", "Blacksmith", "Village forge · Ironwork and repairs"],
	rowan: [
		"Merchant",
		"Merchant",
		"Reedbank market · Apples, pears and orchard fruit",
	],
	bryn: ["Farmer", "Farmer", "West road · Field tending and harvest"],
	alden: ["Guard", "Village guard", "North lane · Village watch"],
	jory: ["Guard", "Village guard", "East road · Village watch"],
};
for (const resident of village) {
	const assignment = jobs[resident.id];
	if (!assignment) continue;
	const [model, profession, note] = assignment;
	resident.model = model;
	resident.profession = profession;
	resident.role = model.toLowerCase();
	resident.dialogue = resident.id === "bram" ? "warden" : resident.id;
	if (note) graphs[resident.id] = { start: { line: note, replies: [leave] } };
	if (model === "Smith" || model === "Merchant") {
		resident.spawn.yaw = Math.PI;
	}
	if (model === "Merchant")
		resident.spawn = { x: -163.25, z: 68.2, yaw: Math.PI };
	if (model === "Farmer") resident.spawn.yaw = Math.PI;
}

// Provisional field reports. Keep existing reply indices and the final exit.
for(const [key,topic,line] of [
 ["warden","Pack Boar reports","Two sightings off the roads. One south of Alderfall, east of the camp track. The other north of Redwood Hunt, west of the Fox Hollow trail."],
 ["alden","How far will a Pack Boar follow me?","They turn back at the edge of their patch. If one spots you, watch its eyes. They go red before it gives chase."],
 ["jory","Where did you see tracks?","Deep split prints in the clearing north of Redwood Hunt. I kept to the trail up to Fox Hollow."],
 ["hal","How do you dodge a Pack Boar?","When it lowers its head for a charge, wait for it to commit. Step across its path. It needs a moment to turn again."],
 ["ivo","What happened south of Alderfall?","I crept round behind one, east of the camp track. It stamped so hard the ground shook. Give it room on every side."]
]){
 const graph=graphs[key]
 graph.start.replies.splice(-1,0,{text:topic,next:'boar',when:{type:'flag',id:'pack-boar-available'}})
 graph.boar={line,replies:back}
}
