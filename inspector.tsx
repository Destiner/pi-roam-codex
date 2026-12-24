import { checkValue, type SessionId } from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { messages } from "@earendil-works/pi-roam/v1/transcript";
import {
	plugin,
	SheetFrame,
	StepsIcon,
	useMessages,
	useNarrowViewport,
	useRegistry,
	useSheet,
} from "@earendil-works/pi-roam/v1/web";
import {
	SessionParts,
	type SideCommandsProps,
	type SidePartProps,
	StepsPane,
	type StepsSpot,
	sidePart,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { createContext, type ReactNode, useContext, useLayoutEffect, useRef, useState } from "react";
import { codexUI } from "./plugin.ts";

type Selection = Required<StepsSpot>;
export type Run = { session: SessionId; spot: StepsSpot };
const token = plugin(codexUI.name).sidePart<Selection | undefined>("inspector");
export const inspectorLabels = codexUI.messages(
	{
		en: { title: "Step details" },
		de: { title: "Schrittdetails" },
		es: { title: "Detalles del paso" },
		fr: { title: "Détails de l’étape" },
		ja: { title: "ステップの詳細" },
		ko: { title: "단계 세부 정보" },
		"zh-Hans": { title: "步骤详情" },
		"zh-Hant": { title: "步驟詳情" },
	},
	"inspector",
);

// Pi mounts side commands once inside each session area, even for a read-only
// viewer. A page portal has no area context; use the opener of its own frame.
const areas = new WeakMap<Element, SideCommandsProps<Selection | undefined>["open"]>();
function Area({ session, open }: SideCommandsProps<Selection | undefined>) {
	const marker = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const frame = marker.current?.closest<HTMLElement>("[data-coding-session]");
		if (!frame || frame.dataset.codingSession !== session) return;
		areas.set(frame, open);
		return () => {
			areas.delete(frame);
		};
	}, [session, open]);
	return <span hidden ref={marker} />;
}

export const inspector = sidePart<Selection | undefined>({
	token,
	title: inspectorLabels.message("title"),
	icon: StepsIcon,
	opens: "open",
	commands: Area,
	route: {
		parse: (piece) => {
			if (piece.length === 0) return { value: undefined, inner: [] };
			const [conversation, run, step] = piece;
			if (
				piece.length !== 3 ||
				!conversation ||
				checkValue(ConversationKey, conversation) !== undefined ||
				!run ||
				!step
			)
				return undefined;
			return { value: { conversation: conversation as ConversationKey, run, step }, inner: [] };
		},
		format: (spot) => (spot ? [spot.conversation, spot.run, spot.step] : []),
	},
	component: ({ session, route }: SidePartProps<Selection | undefined>) =>
		route.value ? <Inspector session={session} spot={route.value} /> : <Empty />,
});

function Empty() {
	const { t } = useMessages(messages);
	return <p data-dc-empty-step="">{t("runGone")}</p>;
}

export const Inspect = createContext<((from: Element, run: Run, step: string) => void) | undefined>(undefined);
export function Inspection({ children }: { children: ReactNode }) {
	const narrow = useNarrowViewport();
	const sheet = useSheet();
	const { t } = useMessages(inspectorLabels);
	const [shown, setShown] = useState<Run>();
	function inspect(from: Element, { session, spot }: Run, step: string) {
		const selection = { ...spot, step };
		const frame = from.closest("[data-coding-session]");
		const open = frame && areas.get(frame);
		if (open && !narrow) return open(selection);
		setShown({ session, spot: selection });
		sheet.open(token.part, { ended: () => setShown(undefined) });
	}
	return (
		<Inspect value={inspect}>
			{children}
			{shown && sheet.isOpen(token.part) ? (
				<SheetFrame title={t("title")} onClose={sheet.close}>
					<Inspector {...shown} />
				</SheetFrame>
			) : null}
		</Inspect>
	);
}

export function useSteps() {
	return useRegistry(SessionParts)?.find((entry) => entry.slot === "side" && entry.part === StepsPane.part);
}

// The public hosted component closes over the transcript's own model and live
// slots. Keep its navigation local: expanding a summary makes no history entry.
function NativeSteps({ session, spot }: Run) {
	const entry = useSteps();
	if (entry?.slot !== "side") return null;
	return (
		<entry.component
			session={session}
			conversation={spot.conversation}
			piece={entry.pieceOf(spot)}
			onPiece={() => {}}
		/>
	);
}

const selected = new WeakMap<Element, StepsSpot>();
const item = "[data-transcript-steps] > [class$='_timeline_root'] > [data-step]";
const trigger = `${item} > [class$='_timeline_header'] > button`;

/** Only the outer timeline changes roles. Nested script calls keep their own accordion. */
function useHeaders(inspector: boolean) {
	const ref = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const root = ref.current;
		if (!root) return;
		function prepare(button: HTMLButtonElement) {
			button.removeAttribute("aria-expanded");
			button.removeAttribute("aria-controls");
			if (inspector) {
				button.disabled = true;
				button.setAttribute("role", "presentation");
			} else {
				// Reopen a summary while the inspector is still showing its selection.
				const frame = button.closest("[data-coding-session]");
				const selection = frame && selected.get(frame);
				if (
					selection &&
					selection.conversation === button.closest<HTMLElement>("[data-transcript]")?.dataset.transcript &&
					selection.step === button.closest<HTMLElement>("[data-step]")?.dataset.step
				)
					button.setAttribute("aria-current", "true");
			}
		}
		const observer = new MutationObserver((changes) => {
			for (const change of changes) {
				if (change.target instanceof Element && change.target.closest('[class$="_timeline_panel"]')) continue;
				if (change.type === "attributes") {
					if (change.target instanceof HTMLButtonElement && change.target.matches(trigger)) prepare(change.target);
					continue;
				}
				for (const node of change.addedNodes)
					if (node instanceof Element) {
						if (node.matches(trigger)) prepare(node as HTMLButtonElement);
						node.querySelectorAll<HTMLButtonElement>(trigger).forEach(prepare);
					}
			}
		});
		root.querySelectorAll<HTMLButtonElement>(trigger).forEach(prepare);
		observer.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["aria-controls", "aria-expanded"],
		});
		return () => observer.disconnect();
	}, [inspector]);
	return ref;
}

function Inspector(run: Run) {
	const ref = useHeaders(true);
	const { conversation, step } = run.spot;
	useLayoutEffect(() => {
		const frame = ref.current?.closest("[data-coding-session]");
		if (!frame || !step) return;
		selected.set(frame, run.spot);
		const current = () =>
			frame.querySelector(
				`[data-transcript="${CSS.escape(conversation)}"] [data-dc-inline] [data-step="${CSS.escape(step)}"] > [class$="_timeline_header"] > button`,
			);
		current()?.setAttribute("aria-current", "true");
		return () => {
			selected.delete(frame);
			current()?.removeAttribute("aria-current");
		};
	}, [ref, conversation, step, run.spot]);
	// A new selection starts a new native accordion with exactly one requested step.
	return (
		<div ref={ref} data-dc-inspector="">
			<NativeSteps key={JSON.stringify(run.spot)} {...run} />
			<div data-dc-missing="">
				<Empty />
			</div>
		</div>
	);
}

export function InlineSteps({ run, id }: { run: Run; id: string }) {
	const inspect = useContext(Inspect);
	const ref = useHeaders(false);
	return (
		<div
			data-dc-inline=""
			id={id}
			ref={ref}
			onClickCapture={(event) => {
				const button = event.target instanceof Element ? event.target.closest(trigger) : null;
				const step = button?.closest<HTMLElement>("[data-step]")?.dataset.step;
				if (!button || !step || !inspect) return;
				event.preventDefault();
				event.stopPropagation();
				inspect(button, run, step);
			}}
		>
			<NativeSteps {...run} />
		</div>
	);
}
