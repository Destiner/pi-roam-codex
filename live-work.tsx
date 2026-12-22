// Pi 1.10's ActivityRow renders the ticker directly, without a replacement token.
// Add a sibling disclosure only while the native Steps button is live. Pi owns
// the list, step labels, failures and the action that opens the full Steps view.
import { ChevronRightIcon, TerminalIcon } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useState } from "react";

/** Pi already displays the work description. Take just its heading, not the
 * growing body. A command is step detail, never the fallback title. */
function heading(root: Element) {
	const text = root.querySelector(":scope > [data-transcript-thought]")?.textContent;
	return text?.trimStart().split("\n", 1)[0]?.trim() || "Working";
}

export function WorkToggle({ root }: { root: Element }) {
	const [expanded, setExpanded] = useState(false);
	const [label, setLabel] = useState(() => heading(root));
	useLayoutEffect(() => {
		const observer = new MutationObserver(() => setLabel(heading(root)));
		observer.observe(root, { childList: true, subtree: true, characterData: true });
		return () => observer.disconnect();
	}, [root]);
	return (
		<button type="button" data-dc-work="" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}>
			<TerminalIcon size={16} />
			<span dir="auto">{label}</span>
			<ChevronRightIcon size={13} />
		</button>
	);
}
