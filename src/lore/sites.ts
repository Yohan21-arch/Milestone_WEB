import type { LoreId } from "./inscriptions.ts";

export const shapes = {
	monument: { foot: 0.57, height: 2.15 },
	tablet: { foot: 0.43, height: 1.35 },
	stone: { foot: 0.46, height: 2 },
	sign: { foot: 0.25, height: 1.86 },
	journal: { foot: 0.395, height: 1.08 },
	book: { foot: 0.395, height: 1.08 },
	scroll: { foot: 0.395, height: 1.08 },
};
export type Site = {
	id: string;
	name: string;
	type: keyof typeof shapes;
	x: number;
	z: number;
	yaw: number;
	radius: number;
	lore: LoreId;
	when?: { type: "discovered"; id: LoreId } | { type: "flag"; id: string };
	onDiscover?: { type: "signal"; id: string };
};
// In metres. The front faces local +Z, rotated about Y in radians.
export const sites: Site[] = [
	{
		id: "alderfall-founders",
		name: "Founders’ Monument",
		type: "monument",
		x: -5,
		z: 62,
		yaw: 1.25,
		radius: 3.4,
		lore: "firstHearth",
	},
	{
		id: "court-measure",
		name: "Carved Tablet",
		type: "tablet",
		x: 105.8,
		z: -208,
		yaw: Math.PI / 2,
		radius: 2.9,
		lore: "oldMeasure",
	},
	{
		id: "camp-log",
		name: "Hunter’s Journal",
		type: "journal",
		x: -58.45,
		z: 151.5,
		yaw: 0.95,
		radius: 2.6,
		lore: "tracks",
	},
	{
		id: "crowbridge-toll",
		name: "Ferryman’s Stone",
		type: "stone",
		x: -100.5,
		z: 66.85,
		yaw: Math.PI,
		radius: 3,
		lore: "ferry",
	},
	{
		id: "reedbank-flood",
		name: "Mill Notice",
		type: "sign",
		x: -158.6,
		z: 59.5,
		yaw: 0,
		radius: 2.9,
		lore: "reeds",
	},
	{
		id: "hartwood-turn",
		name: "Wayside Stone",
		type: "stone",
		x: -50.3,
		z: -66,
		yaw: -1.4,
		radius: 3,
		lore: "bells",
	},
	{
		id: "northwatch-beacon",
		name: "Watchkeeper’s Tablet",
		type: "tablet",
		x: 61.5,
		z: -156.05,
		yaw: -1.55,
		radius: 3,
		lore: "watch",
	},
	{
		id: "barrow-gate",
		name: "Briar Monument",
		type: "monument",
		x: -196.2,
		z: -170.6,
		yaw: 1.2,
		radius: 3.2,
		lore: "briar",
	},
];
export function promptFor(site: Site) {
	return (
		(site.type === "monument" || site.type === "stone" ? "Examine " : "Read ") +
		site.name
	);
}
