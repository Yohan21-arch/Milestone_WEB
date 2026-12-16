import type { LoreId } from "./inscriptions.ts";
import type { Site } from "./sites.ts";

export type DiscoveryEvent = {
	type: "loreDiscovered";
	lore: LoreId;
	site: string;
	signal?: Site["onDiscover"];
};
export function discoveries() {
	const ids = new Set<LoreId>();
	const listeners = new Set<(event: DiscoveryEvent) => void>();
	return {
		has: (id: LoreId) => ids.has(id),
		list: () => [...ids],
		subscribe(listener: (event: DiscoveryEvent) => void) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		record(site: Site) {
			if (ids.has(site.lore)) return;
			ids.add(site.lore);
			const event: DiscoveryEvent = {
				type: "loreDiscovered",
				lore: site.lore,
				site: site.id,
				signal: site.onDiscover,
			};
			for (const fn of listeners) fn(event);
		},
	};
}
// One in-memory ledger for this page, including scene retries.
export const sessionLore = discoveries();
