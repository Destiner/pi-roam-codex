import { useLayoutEffect } from "react";

/** Pi scrolls to a tab chosen in the menu. A file opened by a link or a tree
 * row can also land behind a faded edge. Pan only its own strip when it
 * activates or the pane resizes; don't move the conversation or steal focus. */
export function RevealTab({ band }: { band: Element }) {
	useLayoutEffect(() => {
		const list = band.querySelector("[role=tablist]");
		const viewport = list?.parentElement;
		if (!list || !viewport || viewport === band) return;
		let last: Element | null = null;
		let offset = 0;
		let frame = 0;
		const reveal = () => {
			frame = 0;
			const active = list.querySelector("[data-pane-tab][data-active]");
			if (!active || !active.isConnected || active === last || !viewport.clientWidth) return;
			last = active;
			offset = viewport.scrollLeft;
			if (
				viewport.scrollWidth <= viewport.clientWidth ||
				!["auto", "scroll"].includes(getComputedStyle(viewport).overflowX)
			)
				return;
			const box = viewport.getBoundingClientRect();
			const tab = active.getBoundingClientRect();
			const pad = Math.max(0, Math.min(12, (box.width - tab.width) / 2));
			const delta =
				tab.left < box.left ? tab.left - box.left - pad : tab.right > box.right ? tab.right - box.right + pad : 0;
			if (Math.abs(delta) > 1) {
				viewport.scrollLeft += delta;
				offset = viewport.scrollLeft;
			}
		};
		const queue = () => {
			if (!frame) frame = requestAnimationFrame(reveal);
		};
		const observer = new MutationObserver(queue);
		observer.observe(list, { subtree: true, childList: true, attributeFilter: ["data-active"] });
		const resize = new ResizeObserver(() => {
			// A wider strip clamps the last offset (negative in RTL). Any other pan is the user's.
			const limit = viewport.scrollWidth - viewport.clientWidth;
			if (!limit) {
				offset = 0;
				return;
			}
			const expected = Math.max(-limit, Math.min(limit, offset));
			if (last && (Math.abs(viewport.scrollLeft - expected) > 1 || last.clientWidth > viewport.clientWidth)) return;
			last = null;
			queue();
		});
		resize.observe(viewport);
		return () => {
			observer.disconnect();
			resize.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [band]);
	return null;
}
