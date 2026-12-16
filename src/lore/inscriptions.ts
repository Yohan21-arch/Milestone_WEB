// Editorial drafts. Keep keys stable when revising the text.
export const inscriptions = {
	firstHearth: {
		title: "The First Hearth",
		text: "The river took the lower huts in a single night. Seven families carried their embers uphill in clay pots.\n\nHere, beneath the fallen alder, they lit one fire. Each winter we leave a place beside it.",
	},
	oldMeasure: {
		title: "The Masons’ Measure",
		text: "A hand for the depth of the channel. A pace for the breadth of the stair.\n\nThe same marks appear on the oldest stones across the river. Whoever laid this court knew both banks.",
	},
	tracks: {
		title: "Beyond the Snare Line",
		text: "Third morning of frost. Wolf prints as far as the ash grove, then a track broad enough to take both my boots.\n\nSomething brushed the snow from the branches above my head. Moved the snares closer to camp.",
	},
	ferry: {
		title: "The Ferryman’s Due",
		text: "Once a copper bought passage here. In flood season the ferryman took a length of sound rope instead.\n\nThe last of his rope was braided into the first span of Crowbridge.",
	},
	reeds: {
		title: "The High Water Mark",
		text: "When the water reaches the iron ring, carry the grain to the upper lofts. Leave the mill gate open.\n\nBeneath the posted sheet, a dozen flood years are cut into the wood.",
	},
	bells: {
		title: "Bells in the Hartwood",
		text: "Three bells sounded under the roots at dusk. We marked this tree and walked till moonrise.\n\nBy dawn we stood beside it again. The cut was on the other side.",
	},
	watch: {
		title: "The Last Watch",
		text: "At sundown, light the hill fire. At first light, count the answering fires.\n\nA later hand has scored out every hill name save one. Below it, the tally runs on for thirty nights.",
	},
	briar: {
		title: "The Thornback Guardian",
		text: "The old carvers gave the beast a crown of briars. At its feet they set a gate, no higher than a child.\n\nRain has worn away the words that told which side it guarded.",
	},
};
export type LoreId = keyof typeof inscriptions;
