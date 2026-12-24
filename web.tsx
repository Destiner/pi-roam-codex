// Keep Pi's native editor, commands, message list and Copy action.
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { Components, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { TitleBarView } from "@earendil-works/pi-roam/v1/web/chrome";
import { CodingRailRows, CodingRailSections, CodingScreenTitle } from "@earendil-works/pi-roam/v1/web/coding";
import {
	AnswerFoot,
	type AnswerFootProps,
	ComposerFooterView,
	type ComposerFooterViewProps,
	SessionParts,
	TranscriptColumn,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect } from "react";
import { ScreenTitle, TitleBar } from "./chrome.tsx";
import { ModelPreferences, StartCommands } from "./contract.web.ts";
import { inspector, inspectorLabels } from "./inspector.tsx";
import { PageAdditions } from "./page-additions.tsx";
import { SessionPicker } from "./picker.tsx";
import { codexUI } from "./plugin.ts";
import { queueLabels } from "./queue-labels.ts";
import { ProjectCompose, SidebarHeader } from "./sidebar.tsx";
import { Column, InlineChoice } from "./start.tsx";
import "./tokens.css";
import "./base.css";
import "./session.css";
import "./composer.css";
import "./picker.css";
import "./overlays.css";
import "./controls.css";
import "./rows.css";
import "./settings.css";
import "./extensions.css";
import "./sign-in.css";
import "./workspace.css";
import "./tool-panes.css";
import "./steps.css";
import "./viewers.css";
import "./documents.css";
import "./search.css";
import "./project.css";
import "./places.css";
import "./inbox.css";
import "./requests.css";
import "./activity.css";
import "./sidebar.css";
import "./narrow.css";
import "./attachment-messages.css";
import "./attachment-drop.css";
import "./attachment-drafts.css";
import "./rounded.css";

export default defineFacet((host, self) => {
	host.serve(ModelPreferences, { compose: (table) => table.flatMap(({ value }) => value) });
	host.serve(StartCommands, { compose: (table) => table.map(({ value }) => value) });
	pageHold(self, StaticSummaries);
	self.contribute(SessionParts, [inspector]);
	self.contribute(Translations, [...queueLabels.translations, ...inspectorLabels.translations]);
	self.contribute(CodingRailSections, [
		{ part: codexUI.id("sidebar"), slot: "header", order: 1, component: SidebarHeader },
	]);
	self.contribute(CodingRailRows, [{ kind: Project.name, line: ProjectCompose }]);
	self.contribute(Components, [
		componentOf(TitleBarView, TitleBar, { replaces: true }),
		componentOf(CodingScreenTitle, ScreenTitle, { replaces: true }),
		componentOf(TranscriptColumn, Column, { replaces: true }),
		componentOf(ComposerFooterView, SessionFooter, { replaces: true }),
		componentOf(AnswerFoot, CopyOnly, { replaces: true }),
	]);
});

/** Elanor turns a summary into a scroll wheel on first hover. Skip just its gesture
 * handlers: the browser still scrolls the transcript without turning the summary. */
export function StaticSummaries() {
	useEffect(() => {
		const lifetime = new AbortController();
		const capture = { capture: true, passive: true, signal: lifetime.signal };
		function skipTurn(event: Event) {
			if (event instanceof KeyboardEvent && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
			if (
				event.target instanceof Element &&
				event.target.closest("[data-transcript] [data-transcript-activity][data-turnable]")
			) {
				event.stopPropagation();
			}
		}
		document.addEventListener("wheel", skipTurn, capture);
		document.addEventListener("pointerdown", skipTurn, capture);
		document.addEventListener("keydown", skipTurn, capture);
		return () => lifetime.abort();
	}, []);
	return <PageAdditions />;
}

/** Keep the built-in Copy button, including its tooltip and completion feedback. */
export function CopyOnly(props: AnswerFootProps) {
	return <props.BuiltIn {...props} quoteButton={null} timeNode={null} />;
}

/** Mount in this composer's controls, never another pane's. Keep the native row as a fallback. */
export function SessionFooter(props: ComposerFooterViewProps) {
	return (
		<InlineChoice location={props.location} fallback={<props.BuiltIn {...props} location={null} figures={null} />}>
			<SessionPicker native={props.pickers} />
		</InlineChoice>
	);
}
