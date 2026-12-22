// A project's own make form lives inside Pi's generic Add sheet. Use its
// close and submit buttons, not a second create action or local form state.
import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect } from "react";

export function ProjectActions({ form }: { form: Element }) {
	const step = form.closest("[data-things-make-step]");
	const dialog = step?.closest("[data-sheet-frame=modal]");
	const close = dialog?.querySelector<HTMLButtonElement>("[data-sheet-close]");
	const make = step?.querySelector<HTMLButtonElement>("button[data-things-make-go]");
	const heading = step?.querySelector("[data-things-make-name-open],[data-things-make-name]")?.parentElement;
	const foot = make?.parentElement;
	// Never replace a translation or a more specific label provided by Pi.
	const english = make?.textContent?.trim() === "Make" && /^en(?:-|$)/i.test(document.documentElement.lang || "en");
	useLayoutEffect(() => {
		if (!dialog || !english || !make || make.hasAttribute("aria-label")) return;
		make.setAttribute("aria-label", "Create project");
		make.dataset.dcCreate = "";
		return () => {
			delete make.dataset.dcCreate;
			if (make.getAttribute("aria-label") === "Create project") make.removeAttribute("aria-label");
		};
	}, [make, dialog, english]);
	if (!dialog || !english || !foot || !heading || !close) return null;
	return (
		<>
			{createPortal(<span data-dc-project-label="">Name</span>, heading)}
			{createPortal(
				<button data-dc-cancel="" type="button" onClick={() => close.click()}>
					Cancel
				</button>,
				foot,
			)}
		</>
	);
}
