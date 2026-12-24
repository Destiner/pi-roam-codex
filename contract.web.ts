import type { Context, Host, PiRoamPrincipal, SessionId } from "@earendil-works/pi-roam/v1";
import { codexUI } from "./plugin.ts";

/** Optional labels for existing models. Never changes the provider or model sent to Pi. */
export type ModelPreference = {
	readonly providerName: string;
	readonly model: string;
	readonly name: string;
	readonly alias: string;
	readonly favorite: boolean;
};
export const ModelPreferences = codexUI.registry<readonly ModelPreference[], readonly ModelPreference[]>(
	"model-preferences",
	{ version: 1 },
);

/** Optional plain-text commands for the new-session composer. First match in plugin order wins. */
export type StartCommand = {
	matches(text: string): boolean;
	send(session: SessionId, text: string, context: Context, host: Host<PiRoamPrincipal>): Promise<void>;
};
export const StartCommands = codexUI.registry<StartCommand, readonly StartCommand[]>("start-commands", {
	version: 1,
});
