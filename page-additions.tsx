// One observer shared by the surfaces needing a local DOM anchor.
import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useState } from "react";
import { WorkToggle } from "./live-work.tsx";
import { ProjectActions } from "./project.tsx";
import { QueueLabels } from "./queue-labels.ts";
import { RevealTab } from "./reveal-tab.tsx";

type Mount = { kind: "work" | "project" | "tabs" | "queue"; root: Element; key: number };
const list = "[data-transcript-scroller] > [data-selectable]";
const selector = `[data-transcript-working], [data-coding-project-make], [data-pane-tabs], ${list}`;

export function PageAdditions() {
	const [mounts, setMounts] = useState<Mount[]>([]);
	useLayoutEffect(() => {
		let next = 0;
		const live = new Map<Element, Mount>();
		function add(mark: Element) {
			if (live.has(mark)) return;
			if (mark.matches(list)) {
				live.set(mark, { root: mark, kind: "queue", key: ++next });
				return;
			}
			if (mark.matches("[data-pane-tabs]")) {
				live.set(mark, { root: mark, kind: "tabs", key: ++next });
				return;
			}
			if (mark.matches("[data-coding-project-make]")) {
				live.set(mark, { root: mark, kind: "project", key: ++next });
				return;
			}
			const line = mark.parentElement;
			const root = line?.parentElement;
			if (!root || !line?.matches("button[data-transcript-activity]") || !mark.closest("[data-transcript]")) return;
			live.set(mark, { kind: "work", root, key: ++next });
		}
		document.querySelectorAll(selector).forEach(add);
		if (live.size) setMounts([...live.values()]);
		// Only inspect newly mounted subtrees, not the entire conversation on each token.
		const observer = new MutationObserver((records) => {
			const previous = next;
			const size = live.size;
			for (const record of records) {
				for (const node of record.addedNodes) {
					if (!(node instanceof Element) || !node.isConnected) continue;
					if (node.matches(selector)) add(node);
					if (node.childElementCount) node.querySelectorAll(selector).forEach(add);
				}
			}
			for (const marker of live.keys()) if (!marker.isConnected) live.delete(marker);
			if (next !== previous || size !== live.size) setMounts([...live.values()]);
		});
		observer.observe(document.body, { childList: true, subtree: true });
		return () => observer.disconnect();
	}, []);
	return mounts.map(({ kind, root, key }) =>
		kind === "work" ? (
			createPortal(<WorkToggle root={root} />, root, String(key))
		) : kind === "queue" ? (
			<QueueLabels key={key} list={root} />
		) : kind === "tabs" ? (
			<RevealTab key={key} band={root} />
		) : (
			<ProjectActions key={key} form={root} />
		),
	);
}
