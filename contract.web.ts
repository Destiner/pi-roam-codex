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
