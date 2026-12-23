export type Action =
	| { type: "mission"; id: string }
	| { type: "trade"; id: string };
export type Condition =
	| { type: "heard"; node: string }
	| { type: "flag"; id: string };
export type Reply = {
	text: string;
	next: string | null;
	when?: Condition;
	action?: Action;
};
export type Graph = Record<string, { line: string; replies: Reply[] }>;
export type Hooks = {
	flag?: (npc: string, id: string) => boolean;
	dispatch?: (npc: string, action: Action) => void;
};

export function validateGraph(graph: Graph) {
	if (!Object.hasOwn(graph, "start"))
		throw Error("Dialogue needs a start node");
	for (const [id, node] of Object.entries(graph)) {
		if (!node.replies.some((r) => !r.when))
			throw Error("Missing unconditional reply at " + id);
		for (const r of node.replies) {
			if (r.next !== null && !Object.hasOwn(graph, r.next))
				throw Error("Missing destination at " + id);
			if (r.when?.type === "heard" && !Object.hasOwn(graph, r.when.node))
				throw Error("Missing condition node at " + id);
		}
	}
}

// A response is valid only for the page that offered it.
export function conversation(npc: string, graph: Graph, hooks: Hooks = {}) {
	const heard = new Set<string>();
	let page: ReturnType<typeof visit> | null = visit("start");
	function visit(id: string) {
		heard.add(id);
		const node = graph[id];
		const replies = node.replies.filter(
			({ when }) =>
				!when ||
				(when.type === "heard"
					? heard.has(when.node)
					: hooks.flag?.(npc, when.id)),
		);
		return { id, line: node.line, replies };
	}
	return {
		get page() {
			return page;
		},
		cancel() {
			page = null;
		},
		choose(offered: typeof page, index: number) {
			if (!page || page !== offered) return;
			const reply = page.replies[index];
			if (!reply) return;
			page = null;
			if (reply.action) hooks.dispatch?.(npc, reply.action);
			if (reply.next !== null) page = visit(reply.next);
		},
	};
}
export type Conversation = ReturnType<typeof conversation>;
