import { checkValue, SessionId } from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { messages } from "@earendil-works/pi-roam/v1/transcript";
import { ChevronRightIcon, TerminalIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { memo, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { InlineSteps, Inspect, type Run, useSteps } from "./inspector.tsx";

// The row key follows the preceding message; only the scroll anchor names
// a step. Before the first commit, the streaming ticker supplies its id.
function locate(line: HTMLElement, first: string | undefined): Run | undefined {
	const frame = line.closest<HTMLElement>("[data-coding-session],[data-transcript-session]");
	const session = frame?.dataset.codingSession ?? frame?.dataset.transcriptSession;
	const conversation = line.closest<HTMLElement>("[data-transcript]")?.dataset.transcript;
	const anchor = line.closest<HTMLElement>("[data-row-key]")?.dataset.scrollAnchor;
	const run = anchor?.startsWith("run:") ? anchor.slice(4) : first;
	if (
		!session ||
		!conversation ||
		!run ||
		checkValue(SessionId, session) !== undefined ||
		checkValue(ConversationKey, conversation) !== undefined
	)
		return;
	return { session: session as SessionId, spot: { conversation: conversation as ConversationKey, run } };
}

// PlainList pins a reader at the end as the content grows. Keep a pressed
// summary in view, without following later output or undoing a reader's move.
function keepSummary(root: Element, top: number) {
	const list = root.closest<HTMLElement>("[data-transcript-scroller]");
	if (!list) return;

	const lifetime = new AbortController();
	const observer = new ResizeObserver(() => {
		observer.disconnect();
		if (!root.isConnected || lifetime.signal.aborted) return;
		const box = root.getBoundingClientRect();
		const view = list.getBoundingClientRect();
		const target = Math.min(top, Math.max(view.top, view.bottom - box.height));
		// PlainList treats a return within one pixel of its previous pin as
		// elastic overscroll and snaps back to the bottom.
		if (box.top < target - 2) list.scrollTop += box.top - target + 2;
		lifetime.abort();
	});
	observer.observe(root);
	function cancel() {
		observer.disconnect();
		lifetime.abort();
	}
	for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
		list.addEventListener(event, cancel, { signal: lifetime.signal, passive: true });
	return cancel;
}

// At Pi's highest detail level a call is already a single row. A nested
// standalone line points at its parent script. Never intercept a result card.
export function StepLink({ line }: { line: Element }) {
	const inspect = useContext(Inspect);
	const enabled = useSteps()?.slot === "side";
	useLayoutEffect(() => {
		if (!enabled || !inspect || !(line instanceof HTMLButtonElement)) return;
		const press = (event: MouseEvent) => {
			const step = line.dataset.value;
			const run = locate(line, step);
			if (!step || !run) return;
			event.stopPropagation();
			inspect(line, run, step);
		};
		line.addEventListener("click", press);
		return () => line.removeEventListener("click", press);
	}, [enabled, line, inspect]);
	return null;
}

export const Activity = memo(function Activity({ line }: { line: HTMLButtonElement }) {
	const [run, setRun] = useState<Run>();
	const [heading, setHeading] = useState<string>();
	const work = useRef<HTMLButtonElement>(null);
	const first = useRef<string>(undefined);
	const top = useRef<number>(undefined);
	const id = useId();
	const enabled = useSteps()?.slot === "side";
	const { t } = useMessages(messages);
	const toggle = useCallback(() => {
		if (run) {
			setRun(undefined);
			return true;
		}
		const next = locate(line, first.current);
		if (!next) return false;
		top.current = line.parentElement?.getBoundingClientRect().top ?? 0;
		setRun(next);
		return true;
	}, [line, run]);
	useLayoutEffect(() => {
		const root = line.parentElement;
		if (!root || !enabled) return;
		const original = line.getAttribute("aria-expanded");
		const row = line.closest<HTMLElement>("[data-row-key]");
		let thought: MutationObserver | undefined;
		function label() {
			const text = root?.querySelector(":scope > [data-transcript-thought]")?.textContent;
			setHeading(text?.trimStart().split("\n", 1)[0]?.trim() || t("working"));
		}
		function sync(changes?: MutationRecord[]) {
			if (run && changes?.some((record) => record.target === row) && row?.dataset.scrollAnchor?.startsWith("run:")) {
				observer.disconnect();
				const committed = locate(line, undefined);
				if (committed) setRun(committed);
			}

			const value = line.dataset.value;
			if (value && value !== "waiting" && value !== "done") first.current ??= value;
			if (line.hasAttribute("data-active") && locate(line, first.current)) {
				label();
				if (root && !thought) {
					thought = new MutationObserver(label);
					thought.observe(root, { childList: true, subtree: true, characterData: true });
				}
			} else {
				thought?.disconnect();
				thought = undefined;
				if (work.current === document.activeElement) line.focus({ preventScroll: true });
				setHeading(undefined);
			}
			const expanded = String(!!run);
			if (line.getAttribute("aria-expanded") !== expanded) line.setAttribute("aria-expanded", expanded);
		}
		function press(event: MouseEvent) {
			if (toggle()) event.stopPropagation();
		}
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(line, { attributes: true, attributeFilter: ["data-value", "data-active", "aria-expanded"] });
		if (run && row && !row.dataset.scrollAnchor?.startsWith("run:")) {
			// A transcript opened mid-stream can have missed the first ticker value.
			// Resolve its durable identity once, not for every later call in the run.
			observer.observe(row, { attributes: true, attributeFilter: ["data-scroll-anchor"] });
		}
		line.addEventListener("click", press);
		if (run) line.setAttribute("aria-controls", id);
		return () => {
			observer.disconnect();
			thought?.disconnect();
			line.removeEventListener("click", press);
			line.removeAttribute("aria-controls");
			if (original !== null) line.setAttribute("aria-expanded", original);
			else line.removeAttribute("aria-expanded");
		};
	}, [line, id, run, enabled, t, toggle]);
	useLayoutEffect(() => {
		const root = line.parentElement;
		if (!run || !root || top.current === undefined) return;
		const start = top.current;
		top.current = undefined;
		return keepSummary(root, start);
	}, [line, run]);
	return (
		<>
			{heading !== undefined ? (
				<button
					type="button"
					data-dc-work=""
					ref={work}
					aria-expanded={!!run}
					aria-controls={run ? id : undefined}
					onClick={toggle}
				>
					<TerminalIcon />
					<span dir="auto">{heading}</span>
					<ChevronRightIcon />
				</button>
			) : null}
			{run ? <InlineSteps id={id} run={run} /> : null}
		</>
	);
});
