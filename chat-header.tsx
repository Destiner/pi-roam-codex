import { checkValue, SessionId } from "@earendil-works/pi-roam/v1";
import { CodingApp, messages, Project } from "@earendil-works/pi-roam/v1/coding";
import {
	ChatBubbleIcon,
	createPortal,
	FolderIcon,
	KeyboardArrowDownIcon,
	Menu,
	useLocate,
	useMessages,
	useMessageText,
	useNames,
	usePopup,
	useRegistry,
} from "@earendil-works/pi-roam/v1/web";
import {
	CommandMenu,
	Commands,
	commandsAt,
	runCommand,
	type Scope,
	useCommandsVersion,
} from "@earendil-works/pi-roam/v1/web/kit";
import { Fragment, memo, useLayoutEffect, useState } from "react";
import { Hint } from "./hint.tsx";

const share = "pi.things.share";

function ShareIcon() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M12 14V3m-4.5 4.5L12 3l4.5 4.5M4 12v5a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-5" />
		</svg>
	);
}

// The band's scope is the coding app, not the focused pane (which may be a
// different file). A popup masks the walk; keep the same scope, not stale handlers.
function useChatActions(tab: HTMLButtonElement) {
	const [scope, setScope] = useState<Scope>();
	const version = useCommandsVersion();
	const commands = useRegistry(Commands);
	const menu = useRegistry(CommandMenu);
	const text = useMessageText();
	const { t } = useMessages(messages);
	// biome-ignore lint/correctness/useExhaustiveDependencies: the scope walk changes with the host's commands version
	useLayoutEffect(() => {
		const app = commandsAt(tab).find(({ scope }) => scope.kind === "view" && scope.name === `app ${CodingApp}`);
		if (app) setScope(app.scope);
	}, [tab, version]);
	function action(id: string, label?: string) {
		const declared = commands?.get(id)?.value;
		const handler = scope?.handlers.get(id)?.at(-1);
		if (!handler || !declared || declared.args !== undefined) return [];
		const Icon = id === share ? ShareIcon : declared.icon;
		return [
			{
				id,
				label: label ?? text(declared.title),
				icon: Icon && <Icon />,
				run() {
					if (tab.isConnected && scope?.handlers.get(id)?.at(-1) === handler)
						runCommand(id, () => handler.run(undefined), menu);
				},
			},
		];
	}
	// These three commands return pages for Pi's command palette, not direct mutations.
	const page = (id: string, label: string) => (menu ? action(id, label) : []);
	return [
		[
			...action("pi.coding.pin-session", t("pin")),
			...action("pi.coding.unpin-session", t("unpin")),
			...page("pi.sessions.rename", t("rename")),
			...action(share),
			...action("pi.things.copy-link"),
		],
		action("pi.sessions.move"),
		[...page("pi.sessions.archive", t("archive")), ...page("pi.sessions.delete", t("removeHere"))],
	].filter((group) => group.length > 0);
}

export const chatTab =
	'[data-coding-app="desktop"] [data-coding-area] > [data-pane-layout][data-form="split"] [data-pane-tab="transcript"] > [role="tab"]';

export const ChatHeader = memo(function ChatHeader({ tab }: { tab: HTMLButtonElement }) {
	const frame = tab.closest<HTMLElement>("[data-coding-session]");
	const session = frame?.dataset.codingSession;
	const band = tab.closest<HTMLElement>("[data-pane-tabs]");

	if (
		!session ||
		checkValue(SessionId, session) !== undefined ||
		!band ||
		!tab.parentElement ||
		tab.closest("[data-pane-body]") ||
		frame?.querySelector("[data-coding-session-header]")
	)
		return null;
	return <ChatTitle tab={tab} host={tab.parentElement} band={band} session={session as SessionId} />;
});

function ChatTitle({
	tab,
	host,
	band,
	session,
}: {
	tab: HTMLButtonElement;
	host: HTMLElement;
	band: HTMLElement;
	session: SessionId;
}) {
	const located = useLocate({ kind: "workspace", workspace: session });
	const names = useNames();
	const { t } = useMessages(messages);
	const actions = useChatActions(tab);
	const sharing = actions.flat().find((action) => action.id === share);
	if (located.kind !== "ready" || located.placement !== "workspace") return null;
	const name = names.place(located.row.kind, located.row.name) || t("chat");
	return (
		<>
			{createPortal(
				<span data-dc-chat-title="" title={name}>
					{located.path.at(-2)?.kind === Project.name ? <FolderIcon /> : <ChatBubbleIcon />}
					<bdi>{name}</bdi>
				</span>,
				tab,
			)}
			{actions.length > 0 &&
				createPortal(<ChatMenu actions={actions} tab={tab} host={host} label={t("actions", name)} />, host)}
			{sharing &&
				createPortal(
					<Hint text={sharing.label}>
						<button type="button" data-dc-share="" aria-label={sharing.label} onClick={sharing.run}>
							{sharing.icon}
						</button>
					</Hint>,
					band,
				)}
		</>
	);
}

function ChatMenu({
	actions,
	tab,
	host,
	label,
}: {
	actions: ReturnType<typeof useChatActions>;
	tab: HTMLButtonElement;
	host: HTMLElement;
	label: string;
}) {
	const popup = usePopup();
	const { onOpenChange } = popup;
	// Keep the actual tab (drag, keyboard switching and context menu). Only a
	// second press, on a selected tab, is also a menu request.
	useLayoutEffect(() => {
		const request = (event: MouseEvent | KeyboardEvent) => {
			if (event.defaultPrevented || !host.hasAttribute("data-active")) return;
			if (event instanceof KeyboardEvent) {
				if (event.key !== "ArrowDown" || event.metaKey || event.ctrlKey || event.shiftKey) return;
				event.preventDefault();
			}
			onOpenChange(true);
		};
		tab.addEventListener("click", request);
		tab.addEventListener("keydown", request);
		return () => {
			tab.removeEventListener("click", request);
			tab.removeEventListener("keydown", request);
		};
	}, [tab, host, onOpenChange]);
	return (
		<Menu.Root popup={popup}>
			<Menu.Trigger data-dc-chat-menu-button="" aria-label={label}>
				<KeyboardArrowDownIcon />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner anchor={host} align="start" sideOffset={5}>
					<Menu.Popup data-dc-chat-menu="" aria-label={label}>
						{actions.map((group, index) => (
							<Fragment key={group[0]?.id}>
								{index > 0 && <Menu.Separator />}
								{group.map(({ id, icon, label, run }) => (
									<Menu.Item
										key={id}
										data-dc-command={id}
										icon={icon}
										closeOnClick
										onClick={() => {
											onOpenChange(false);
											run();
										}}
									>
										{label}
									</Menu.Item>
								))}
							</Fragment>
						))}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}
