// One observer shared by the surfaces needing a local DOM anchor.
import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useLayoutEffect, useState } from "react";
import { ChatHeader, chatTab } from "./chat-header.tsx";
import { Inspection } from "./inspector.tsx";
import { Activity, StepLink } from "./live-work.tsx";
import { ProjectActions } from "./project.tsx";
import { QueueLabels } from "./queue-labels.ts";
import { RevealTab } from "./reveal-tab.tsx";

type Addition = {
	selector: string;
	render(root: Element, key: number): ReactNode;
};
type Mount = { render: Addition["render"]; root: Element; key: number };

const additions: Addition[] = [
	{
		selector: "[data-transcript-scroller] > [data-selectable]",
		render: (list, key) => <QueueLabels key={key} list={list} />,
	},
	{
		selector: chatTab,
		render: (tab, key) => (tab instanceof HTMLButtonElement ? <ChatHeader tab={tab} key={key} /> : null),
	},
	{ selector: "[data-pane-tabs]", render: (band, key) => <RevealTab key={key} band={band} /> },
	{ selector: "[data-coding-project-make]", render: (form, key) => <ProjectActions key={key} form={form} /> },
	{
		selector: '[data-transcript] :is([data-row-key^="s:"],[data-row-key^="n:"]) button[data-transcript-step-row]',
		render: (line, key) => <StepLink key={key} line={line} />,
	},
	{
		selector: "[data-transcript] button[data-transcript-activity]",
		render(mark, key) {
			const root = mark.parentElement;
			return root && mark instanceof HTMLButtonElement
				? createPortal(<Activity line={mark} />, root, String(key))
				: null;
		},
	},
];
const selector = additions.map((item) => item.selector).join(", ");

export function PageAdditions() {
	const [mounts, setMounts] = useState<Mount[]>([]);
	useLayoutEffect(() => {
		let next = 0;
		const live = new Map<Element, Mount>();
		function add(mark: Element) {
			if (live.has(mark)) return;
			const addition = additions.find((item) => mark.matches(item.selector));
			if (addition) live.set(mark, { root: mark, render: addition.render, key: ++next });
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
	return <Inspection>{mounts.map(({ render, root, key }) => render(root, key))}</Inspection>;
}
