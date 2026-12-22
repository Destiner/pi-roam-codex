import { Tooltip } from "@earendil-works/elanor-react";
import type { ReactElement } from "react";

/** Use the same portal as Pi. The original element stays the trigger: no
 * wrapper around a button, link or menu, no change to its accessible name. */
export function Hint({ children, text }: { children: ReactElement; text?: string }) {
	if (!text) return children;
	return (
		<Tooltip.Root>
			<Tooltip.Trigger render={children} />
			<HintPopup text={text} />
		</Tooltip.Root>
	);
}

export function HintPopup({ text }: { text?: string }) {
	return (
		<Tooltip.Portal>
			<Tooltip.Positioner sideOffset={6}>
				<Tooltip.Popup>{text}</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	);
}
