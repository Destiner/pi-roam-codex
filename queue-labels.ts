import { messages } from "@earendil-works/pi-roam/v1/transcript";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect } from "react";
import { codexUI } from "./plugin.ts";

export const queueLabels = codexUI.messages({
	en: { queued: "Queued", steered: "Steered" },
	de: { queued: "Eingereiht", steered: "Steuerung" },
	es: { queued: "Pendiente", steered: "Dirigido" },
	fr: { queued: "Attente", steered: "Orientation" },
	ja: { queued: "待機中", steered: "割り込み" },
	ko: { queued: "대기", steered: "조정" },
	"zh-Hans": { queued: "已排队", steered: "待插话" },
	"zh-Hant": { queued: "已排入佇列", steered: "待插話" },
});

const queued = '[data-row-key^="q:"]';

function queueRow(node: Node) {
	return node instanceof Element && node.matches(queued);
}

/** Pi puts the mode on the last row of each same-author, same-mode run.
 * Walk backwards from those notes, never from a message's own text. */
export function QueueLabels({ list }: { list: Element }) {
	const { t } = useMessages(messages);
	const { t: short } = useMessages(queueLabels);
	useLayoutEffect(() => {
		const labels = new Map([
			[t("queuedSteer"), short("steered")],
			[t("queuedFollowUp"), short("queued")],
		]);
		const marked = new Set<HTMLElement>();
		const observer = new MutationObserver((changes) => {
			for (const { target, addedNodes, removedNodes } of changes) {
				if (target !== list || [...addedNodes, ...removedNodes].some(queueRow)) return sync();
			}
		});
		function sync() {
			// Observe only list membership and queued rows, never the streaming answer.
			observer.disconnect();
			observer.observe(list, { childList: true });
			const stale = new Set(marked);
			let next: Element | null = null;
			let status = "";
			for (const row of [...list.querySelectorAll(`:scope > ${queued}`)].reverse()) {
				observer.observe(row, { childList: true, subtree: true, characterData: true });
				const message = row.querySelector<HTMLElement>(":scope > [data-transcript-user][data-pending]");
				if (!message) continue;
				if (row.nextElementSibling !== next) status = "";
				next = row;
				const note = message.querySelector(":scope > :first-child > div > [data-transcript-note]");
				if (note) status = labels.get(note.textContent.trim()) ?? "";
				if (!status) continue;
				if (message.dataset.dcQueue !== status) message.dataset.dcQueue = status;
				marked.add(message);
				stale.delete(message);
			}
			for (const message of stale) {
				delete message.dataset.dcQueue;
				marked.delete(message);
			}
		}
		sync();
		return () => {
			observer.disconnect();
			for (const message of marked) delete message.dataset.dcQueue;
		};
	}, [list, t, short]);
	return null;
}
