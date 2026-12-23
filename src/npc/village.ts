import estate from "../world/publicLots.json" with {type:"json"};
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
		spawn: { x: -1.75, z: -20.8, yaw: 2.92 },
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
			line: "Follow the north road to Northwatch. Take the ridge trail northeast to the broken arches and look for a wren cut into the stone.",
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
		-12.764,
		41.78,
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
 19,61.65,Math.PI,
 "Oak for the posts, ash for the handles. A loose rail here can spoil a whole day at the stable.",23,61.65,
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
		"Farmer",
		"Farmer",
		-69.5,
		82,
		Math.PI / 2,
		"The heads are heavy already. We'll start cutting here by the river.",
		-69.5,
		87,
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
		-166,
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
		"Follow the farm track south and look for smoke from the hunters' fire.",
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
		"I look for Northwatch first. From there the ridge leads to the old arches.",
	],
	[
		"Ralf",
		"Bram",
		"Mason",
		57,
		-156,
		2.9,
		"They used to haul stone up here by sled. I keep an eye on the ridge while I check the masonry.",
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
// Field hands stay to the sides of the gates. Service routes leave the cart track open.
const farmHands: Home[] = [
	["Nessa", "Fern", "Reaper", -70, 94, 0, "Bryn cuts the first swath. I follow with the sickle.", -70, 101],
	["Tobin", "Flax", "Gardener", -70, 116, 0, "I water the outer rows first. The ones by the river stay damp.", -70, 110],
	["Linn", "Heather", "Sheaf binder", -59, 133, 1.57, "Twist a few long stalks together and the whole sheaf holds.", -52, 133],
	["Garran", "Ash", "Barn hand", -59.5, 96, -1.5, "Stack the dry hay high. We need the floor clear for the grain."],
	["Alys", "Rose", "Carter", -45, 112, 0, "First cart goes to Reedbank before the market opens.", -45, 103],
	["Odo", "Reed", "Storekeeper", -44, 126, -1.4, "I keep the seed grain apart. That's next spring in those sacks."],
];
// The two hearth seats belong to Hal and Ivo. The other hunters work outside.
const outpost: Home[] = [
	["Sellen", "HunterOak", "Archer", -41.5, 164.6, Math.PI,
	 "I check every shaft before I take it into the woods. A bent one costs you your supper.", -41.5, 169.8],
	["Tor", "HunterAsh", "Scout", -69, 155.8, 1.85,
	 "I keep watch on the western track. You can hear a cart long before you see it.", -72.6, 154.3],
	["Wulf", "Reed", "Quartermaster", -49.65, 160.5, -1.57,
	 "Dry cord in the first shed, smoked venison in the second. Keep the doors shut behind you.", -49.65, 166.6],
];
for (const home of [...homes, ...farmHands, ...outpost]) {
	const [name, model, profession, x, z, yaw, line, tx, tz] = home;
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
		seated: profession === "Hunter" || id==="ada",
		role: outpost.includes(home) ? "hunter" : farmHands.includes(home) ? "farmhand" : model === "Farmer" ? "farmer" : profession === "Hunter" ? "hunter" : "local",
		dialogue: id,
		radius: 2.8,
		routine: waypoints ? "patrol" : "idle",
		tint: 0xffffff,
	});
}

const back = [{ text: "Back", next: "start" }, leave];
graphs.warden = {
	start: {
		line: "Welcome to my court. Which road brought you to Alderfall?",
		replies: [
			{ text: "The Warden’s responsibilities", next: "duties" },
			{ text: "Alderfall Valley", next: "valley" },
			{ text: "Monster hunting", next: "hunt" },
			leave,
		],
	},
	duties: {
		line: "I send the watch out in pairs. One reads the tracks, the other keeps an eye on the trees.",
		replies: back,
	},
	valley: {
		line: "The Old Court lies north of Alderfall. The western road leads through Crowbridge to Reedbank.",
		replies: back,
	},
	hunt: {
		line: "Wolves hunt in Hartwood and Redwood. Ask the hunters south of the farm about the pair in the southern woods.",
		replies: back,
	},
};
const jobs: Record<string, [string, string, string]> = {
	bram: ["Warden", "Warden", ""],
	edric: ["Smith", "Blacksmith", "Hear the change in pitch? One more heat and this iron will take the bend."],
	rowan: [
		"Merchant",
		"Merchant",
		"Pears on the left, apples on the right. Mind the soft ones. They came over Crowbridge this morning.",
	],
	alden: ["Guard", "Village guard", "Keep the lane to the manor clear. The watch comes through here after dark."],
	jory: ["Guard", "Village guard", "East for Redwood. Stay on the road past the stables and keep the trees in sight."],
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
}

// Work routes start and end at the resident's existing station.
const rounds:Record<string,[number,number]>={
 ralf:[54,-154],
 garran:[-59.5,91],odo:[-44,129]
}
for(const n of village){
 const stop=rounds[n.id]
 if(!stop)continue
 n.routine="patrol"
 n.waypoints=[{x:stop[0],z:stop[1]},{x:n.spawn.x,z:n.spawn.z}]
}

// Local jobs remain anchored. Only off-duty residents pick destinations.
const yards:Record<string,number>={
 maud:6,tessa:6.5,anwen:7,merrin:6,elsa:7,
 hilda:6,lewin:5,beth:5.5,freya:7
}
for(const n of village){
 if(yards[n.id]){
  n.roam=yards[n.id]
  n.routine="idle"
  delete n.waypoints
 }
 if(n.id==="rose"||n.id==="rowan"){
  const baker=n.id==="rose"
  n.stall=baker?{x:-9,z:34}:{x:-157,z:69}
  n.spawn=baker?{x:-8.8,z:31.65,yaw:-Math.PI/2}:{x:-154.62,z:69,yaw:0}
  n.routine="idle"
  delete n.waypoints
 }
 if(n.id==="bram"){
  // Derive the lateral axis from the two rails and the front from the landing.
  const manor=estate.manor
  const offset=(name:string)=>{
   const box=manor.boxes.find(b=>b[0]===name)
   if(!box)throw Error("Manor missing "+name)
   return {x:Number(box[1]),z:Number(box[3])}
  }
  const west=offset("RailWest"),east=offset("RailEast"),landing=offset("Landing")
  const angle=Math.atan2(east.z-west.z,east.x-west.x)
  const right=Math.cos(angle),depth=Math.sin(angle)
  const point=(side:number)=>({x:manor.x+landing.x-depth*5.5+side*right,z:manor.z+landing.z+right*5.5+side*depth})
  n.spawn={...point(-1.75),yaw:Math.PI-angle}
  n.routine="patrol"
  n.waypoints=[point(3),point(-3)]
 }
}

// Field reports. Keep existing reply indices and the final exit.
for(const [key,topic,line] of [
 ["warden","Pack Boar reports","Three sightings off the roads. Two in Redwood, north and southeast of the hunt. The third is in Hartwood, west of the trail to Long Barrow."],
 ["alden","How far will a Pack Boar follow me?","They turn back at the edge of their patch. If one spots you, watch its eyes. They go red before it gives chase."],
 ["jory","Where did you see tracks?","Deep split prints in the clearing north of Redwood Hunt. I kept to the trail up to Fox Hollow."],
 ["hal","How do you dodge a Pack Boar?","When it lowers its head for a charge, wait for it to commit. Step across its path. It needs a moment to turn again."],
 ["ivo","What happened south of Alderfall?","I crept round behind one, east of the camp track. It stamped so hard the ground shook. Give it room on every side."]
]){
 const graph=graphs[key]
 graph.start.replies.splice(-1,0,{text:topic,next:'boar',when:{type:'flag',id:'pack-boar-available'}})
 graph.boar={line,replies:back}
}
const topics:Record<string,[string,string]>={
 edric:["What are you making?","A strap for the stable gate. A hinge takes the weight, but the strap keeps the planks together."],
 rowan:["Where do the carts come from?","Grain comes up from the riverside fields. At the iron ring we start carrying sacks upstairs. Read the notice by the stalls."],
 giles:["What did the crossing cost?","A copper in fair water. In flood, good rope was worth more. Look for the stone by the bridge."],
 ralf:["What did the watch count?","Answering fires. Look at the tablet beside the post. Someone scratched out nearly every name, but left the count."],
 bryn:["Where does this wheat go?","Some stays in the barn for seed. Alys takes the rest across Crowbridge to Reedbank."],
 sellen:["Why practise so close?","At this distance I can see the shaft wobble. I want a clean draw before I step back."],
 tor:["Is the southern track safe?","Two sets of wolf prints beyond the camp. Watch both sides of the clearing."],
 wulf:["Where are the supplies?","The sheds are east of the fire. We keep the meat away from the bowstrings."],
 hal:["What did you find beyond camp?","Read the journal behind us. Those tracks were reason enough to pull the snares closer."],
 ivo:["May I rest here?","Aye. Wait until the fighting is over, then sit by the fire. Stay until you've got your breath and strength back."],
 nell:["What lies west?","Crowbridge, then Reedbank. Look for the river mark among the stalls."],
 willem:["How do you test a rail?","A tap near the peg tells you. A sound joint rings. A split one rattles."]
}
for(const [id,[text,line]] of Object.entries(topics)){
 const graph=graphs[id]
 graph.start.replies.splice(-1,0,{text,next:"local"})
 graph.local={line,replies:back}
}
