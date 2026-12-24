// Keep Pi's rail, including its pin/filter holds, folder state, drag handles,
// menus, and drawer. Use the native compact triggers, including keyboard focus.
import { mayMake } from "@earendil-works/pi-roam/v1";
import { CodingApp, messages, Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	AddThing,
	CheckIcon,
	createPortal,
	DockToRightIcon,
	EditSquareIcon,
	FolderIcon,
	HomeIcon,
	homePath,
	InboxIcon,
	KeyboardArrowDownIcon,
	LayersIcon,
	Menu,
	PersonIcon,
	SettingsIcon,
	useLinkHref,
	useLinks,
	useMe,
	useMessages,
	useNarrowViewport,
	useRegistry,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import {
	messages as chromeMessages,
	HostNeedsSeparateBar,
	MeModalRoute,
	TitleBarItem,
} from "@earendil-works/pi-roam/v1/web/chrome";
import type { RailModel, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useModalRouteHref } from "@earendil-works/pi-roam/v1/web/kit";
import { type ReactElement, type ReactNode, useLayoutEffect, useRef, useState } from "react";

import { RailStatus } from "./chrome.tsx";
import { Hint } from "./hint.tsx";

const session = '[data-coding-item-of="session"]';
const place = '[data-coding-item-of="place"]';
const levels = "[data-coding-level] > ul";
const rootList = `[data-coding-places] > ${levels}`;

type Slots = {
	foot: Element | null;
	newButton: HTMLElement | null;
	compactNew: HTMLElement | null;
	list: Element | null;
	groups: Element[];
	inbox: HTMLElement | null;
	waiting: boolean;
	pressed: boolean;
	label: string | null;
	settings: HTMLElement | null;
	collapse: HTMLElement | null;
	collapsed: boolean;
};

/** Pi splits the rail and footer into separate components. Track only structural
 * changes in this sidebar, never other panes, the chat stream or ticking times. */
function slots(sidebar: Element): Slots {
	const foot = sidebar.querySelector("[data-coding-rail-foot]");
	const inbox = foot?.querySelector<HTMLElement>("[data-coding-inbox-entry]") ?? null;
	return {
		foot,
		collapsed: sidebar.hasAttribute("data-collapsed"),
		inbox,
		waiting: !!inbox?.querySelector("[data-coding-inbox-badge]"),
		pressed: inbox?.getAttribute("aria-pressed") === "true",
		label: inbox?.getAttribute("aria-label") ?? null,
		settings: foot?.querySelector<HTMLElement>("[data-coding-pi-settings]") ?? null,
		collapse: foot?.querySelector<HTMLElement>("[data-coding-rail-collapse]") ?? null,
		newButton: sidebar.querySelector<HTMLElement>("[data-coding-rail-actions] [data-coding-new]"),
		compactNew: sidebar.querySelector<HTMLElement>("[data-coding-compact-top] [data-coding-new]"),
		list: sidebar.querySelector(rootList),
		groups: Array.from(sidebar.querySelectorAll(`${place} ${levels}:has(> :nth-child(6 of ${session}))`)),
	};
}

function useSidebar() {
	const head = useRef<HTMLDivElement>(null);
	const toggle = useRef<HTMLButtonElement>(null);
	const [view, setView] = useState<Slots>();
	useLayoutEffect(() => {
		const sidebar = head.current?.closest("[data-coding-sidebar]");
		if (!sidebar) return;
		const sync = () => setView(slots(sidebar));
		// Preserve the focus of the native collapse control across the switch
		// between the compact footer and the full sidebar header.
		let focusFrame = 0;
		const focusToggle = () => {
			const compact = sidebar.hasAttribute("data-collapsed");
			const native = sidebar.querySelector<HTMLElement>("[data-coding-rail-collapse]");
			cancelAnimationFrame(focusFrame);
			if (compact && document.activeElement === toggle.current) native?.focus({ preventScroll: true });
			if (!compact && document.activeElement === native) {
				// In a native window the new control mounts in Pi's title bar after the rail opens.
				focusFrame = requestAnimationFrame(() => {
					if (document.activeElement === native || document.activeElement === document.body)
						toggle.current?.focus({ preventScroll: true });
				});
			}
		};
		sync();
		const changes =
			"[data-coding-rail-foot], [data-coding-inbox-entry], [data-coding-inbox-badge], [data-coding-pi-settings], [data-coding-rail-collapse], [data-coding-new], [data-coding-level], [data-coding-item-of]";
		const observer = new MutationObserver((records) => {
			if (records.some((record) => record.attributeName === "data-collapsed" && record.target === sidebar)) {
				focusToggle();
				return sync();
			}
			for (const record of records) {
				if (record.type === "attributes") {
					if (record.target instanceof Element && record.target.matches("[data-coding-inbox-entry]"))
						return sync();
					continue;
				}
				for (const node of [...record.addedNodes, ...record.removedNodes]) {
					if (
						node instanceof Element &&
						(node.matches(changes) || (node.childElementCount && node.querySelector(changes)))
					)
						return sync();
				}
			}
		});
		observer.observe(sidebar, {
			subtree: true,
			childList: true,
			attributeFilter: ["aria-pressed", "aria-label", "data-collapsed"],
		});
		return () => {
			observer.disconnect();
			cancelAnimationFrame(focusFrame);
		};
	}, []);
	return { head, view, toggle };
}

function RailMenu({
	trigger,
	label,
	align,
	children,
}: {
	trigger: ReactElement;
	label?: string;
	align: "start" | "end";
	children: ReactNode;
}) {
	return (
		<Menu.Root>
			<Hint text={label}>{trigger}</Hint>
			<Menu.Portal>
				<Menu.Positioner align={align} sideOffset={4}>
					<Menu.Popup data-dc-rail-menu="">{children}</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

export function SidebarHeader({ model }: { model: RailModel }) {
	return useNarrowViewport() ? null : <DesktopHeader model={model} />;
}

function DesktopHeader({ model }: { model: RailModel }) {
	const { t } = useMessages(messages);
	const me = useMe();
	const { t: chrome } = useMessages(chromeMessages);
	const modalHref = useModalRouteHref();
	const href = useLinkHref();
	const { head, view, toggle } = useSidebar();
	const separate = useRegistry(HostNeedsSeparateBar);
	const root = model.source.useFacts(model.root);
	const allowed = root.kind === "ready" ? root.value.makes : [];
	const createProject = allowed.includes(Project.name);
	const createSession = allowed.includes(SessionWorkspace.name);
	const [adding, setAdding] = useState<"project" | "any">();
	const close = () => setAdding(undefined);
	const collapse = view?.collapse && (
		<Hint text={t("collapseRail")}>
			<button
				type="button"
				data-dc-collapse=""
				ref={toggle}
				aria-expanded="true"
				aria-label={t("collapseRail")}
				onClick={() => view.collapse?.click()}
			>
				<DockToRightIcon />
			</button>
		</Hint>
	);
	const menu = (trigger: ReactNode, name?: string) => (
		<RailMenu
			label={name}
			align="start"
			trigger={
				<Menu.Trigger data-dc-pi="" aria-label={name}>
					{trigger}
				</Menu.Trigger>
			}
		>
			{name !== undefined && (
				<Menu.LinkItem closeOnClick href={modalHref(MeModalRoute)} icon={<PersonIcon />}>
					{chrome("me")}
				</Menu.LinkItem>
			)}
			<Menu.LinkItem closeOnClick href={href(homePath([]))} icon={<HomeIcon />}>
				{t("home")}
			</Menu.LinkItem>
			{createProject && (
				<Menu.Item closeOnClick icon={<FolderIcon />} onClick={() => setAdding("project")}>
					{t("newProject")}
				</Menu.Item>
			)}
			{allowed.length > 0 && (
				<Menu.Item closeOnClick icon={<AddIcon />} onClick={() => setAdding("any")}>
					{t("newAny")}
				</Menu.Item>
			)}
			{view?.settings && (
				<Menu.Item closeOnClick icon={<SettingsIcon />} onClick={() => view.settings?.click()}>
					{t("settings")}
				</Menu.Item>
			)}
		</RailMenu>
	);
	return (
		<>
			<div ref={head} data-dc-rail-head="">
				{separate && !view?.collapsed && collapse ? <TitleBarItem>{collapse}</TitleBarItem> : collapse}
				{menu(
					<>
						Pi <KeyboardArrowDownIcon />
					</>,
				)}
				<RailMenu
					label={t("things")}
					align="end"
					trigger={
						<Menu.Trigger data-dc-layers={model.thingsShown} aria-label={t("things")}>
							<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
								<path
									d="M2 4h12M4.5 8h7M6.5 12h3"
									stroke="currentColor"
									strokeWidth="1.2"
									strokeLinecap="round"
								/>
							</svg>
						</Menu.Trigger>
					}
				>
					{(
						[
							["none", "hideThings"],
							["content", "showContent"],
							["all", "showAllThings"],
						] as const
					).map(([mode, label]) => (
						<Menu.Item
							key={mode}
							closeOnClick
							data-dc-layers={mode}
							icon={<LayersIcon />}
							endAdornment={model.thingsShown === mode ? <CheckIcon /> : null}
							onClick={() => model.showThings(mode)}
						>
							{t(label)}
						</Menu.Item>
					))}
				</RailMenu>
			</div>
			{view?.inbox && (
				<button
					type="button"
					data-dc-inbox=""
					aria-label={view.label ?? t("inbox")}
					aria-current={view.pressed ? "page" : undefined}
					aria-pressed={view.pressed}
					onClick={() => view.inbox?.click()}
				>
					<InboxIcon />
					{t("inbox")}
					{view.waiting && <i aria-hidden="true" />}
				</button>
			)}
			{view?.newButton &&
				createSession &&
				createPortal(
					<span data-dc-new="">
						<EditSquareIcon />
						{t("newSession")}
					</span>,
					view.newButton,
				)}
			{view?.compactNew &&
				createSession &&
				createPortal(
					<span data-dc-compact-new="" aria-hidden="true">
						<EditSquareIcon />
					</span>,
					view.compactNew,
				)}
			{view?.foot?.parentElement && createPortal(<RailStatus />, view.foot.parentElement)}
			{view?.foot &&
				me?.kind === "person" &&
				createPortal(
					menu(
						<>
							<span aria-hidden="true" data-dc-avatar="">
								{Array.from(me.name.trim()).slice(0, 2).join("").toUpperCase()}
							</span>
							<span>{me.name}</span>
						</>,
						me.name,
					),
					view.foot,
				)}
			{view?.list &&
				createPortal(
					<>
						<li data-dc-group="projects">
							<h3>Projects</h3>
							{createProject && (
								<Hint text={t("newProject")}>
									<button type="button" aria-label={t("newProject")} onClick={() => setAdding("project")}>
										<AddIcon />
									</button>
								</Hint>
							)}
						</li>
						<li data-dc-group="sessions">
							<h3>Sessions</h3>
						</li>
					</>,
					view.list,
				)}
			{view?.groups.map((group) =>
				createPortal(<MoreSessions />, group, group.parentElement?.getAttribute("data-coding-level")),
			)}
			{adding && (
				<AddThing
					workspace={model.root}
					opens
					start={adding === "project" ? { kind: Project.name } : undefined}
					instead={
						createSession && view?.newButton
							? new Map([[SessionWorkspace.name, () => view.newButton?.click()]])
							: undefined
					}
					onClose={close}
					onAdded={close}
				/>
			)}
		</>
	);
}

function MoreSessions() {
	const [expanded, setExpanded] = useState(false);
	return (
		<li data-dc-more={expanded ? "all" : "five"}>
			<button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
				{expanded ? "Show less" : "Show more"}
			</button>
		</li>
	);
}

const makes = ["makes"] as const;
/** A project opens its own start composer in Coding. Do not offer the shortcut
 * for a read-only project or for any other kind of place. */
export function ProjectCompose({ row }: { row: RailRow }) {
	const narrow = useNarrowViewport();
	const links = useLinks();
	const { t } = useMessages(messages);
	const project = useWorkspace(narrow ? undefined : row.workspace, makes);
	if (project.kind !== "ready" || !mayMake(project.held.data.makes, SessionWorkspace)) return null;
	// Name the explicit start route: a plain project link may open its overview.
	const destination = { kind: "app", app: CodingApp, piece: ["~new", row.workspace] } as const;
	const label = `${t("newSession")} · ${row.name}`;
	return (
		<Hint text={label}>
			<a
				href={links.href({ kind: "workspace", workspace: row.workspace }, destination)}
				data-dc-project-start=""
				aria-label={label}
			>
				<EditSquareIcon />
			</a>
		</Hint>
	);
}
