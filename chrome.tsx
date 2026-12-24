import { Tooltip } from "@earendil-works/elanor-react";
import { createPortal, useNarrowViewport } from "@earendil-works/pi-roam/v1/web";
import type { TitleBarViewProps } from "@earendil-works/pi-roam/v1/web/chrome";
import type { CodingScreenTitleProps } from "@earendil-works/pi-roam/v1/web/coding";
import { type ReactNode, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { HintPopup } from "./hint.tsx";

// The chrome and the coding app are siblings. Share only the destination,
// never another copy of Pi's connection state, owner check or plugin status.
const listeners = new Set<() => void>();
let target: HTMLDivElement | null = null;
function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
function setTarget(node: HTMLDivElement | null) {
	target = node;
	for (const notify of listeners) notify();
}
function attach(node: HTMLDivElement) {
	setTarget(node);
	return () => {
		if (target === node) setTarget(null);
	};
}

export function RailStatus() {
	return <div data-dc-rail-status="" ref={attach} />;
}

/** Keep the live region mounted even when empty. In the compact rail,
 * expose the native localized label and count on hover or keyboard focus. */
function Indicator({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [text, setText] = useState("");
	useLayoutEffect(() => {
		const box = ref.current;
		if (!open || !box) return;
		const sync = () => {
			const label = box.querySelector("output > span");
			setText(label && label.scrollWidth > label.clientWidth ? (label.textContent ?? "") : "");
		};
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(box, { attributeFilter: ["aria-label"], subtree: true, childList: true });
		return () => observer.disconnect();
	}, [open]);
	return (
		<Tooltip.Root onOpenChange={setOpen}>
			<Tooltip.Trigger render={<div data-dc-indicator="" ref={ref} />}>{children}</Tooltip.Trigger>
			{text && <HintPopup text={text} />}
		</Tooltip.Root>
	);
}

// The desktop transcript tab already names the session, even with the rail collapsed.
export function ScreenTitle({ BuiltIn, shows }: CodingScreenTitleProps) {
	const narrow = useNarrowViewport();
	return !narrow && shows.kind === "session" ? null : <BuiltIn shows={shows} />;
}

export function TitleBar(props: TitleBarViewProps) {
	const slot = useSyncExternalStore(subscribe, () => target);
	// The phone account slot can be the whole navigation menu. Pages without
	// a sidebar keep Pi's status indicators where the host expects them.
	if (props.form === "phone") return <props.BuiltIn {...props} />;
	if (!slot) return <props.BuiltIn {...props} account={null} />;
	return (
		<>
			<props.BuiltIn {...props} account={null} plugins={null} connection={null} />
			{createPortal(
				<>
					{props.plugins && <Indicator>{props.plugins}</Indicator>}
					<Indicator>{props.connection}</Indicator>
				</>,
				slot,
			)}
		</>
	);
}
