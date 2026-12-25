import logger from "@src/utils/logger";
import type { PlayTimeSettings, Settings } from "./settings";

export const SETTINGS_LOAD_TIMEOUT_MS = 3000;

interface SettingsLoadHandlers {
	onLoaded: (settings: PlayTimeSettings) => void;
	onFallback: () => void;
	notifyError: (error: unknown) => void;
}

export function getErrorText(error: unknown): string {
	const message = (error as { message?: unknown } | null | undefined)?.message;

	if (typeof message === "string" && message !== "") return message;
	if (typeof error === "string") return error;

	return JSON.stringify(error) ?? String(error);
}

export function loadSettings(
	settings: Pick<Settings, "get">,
	{ onLoaded, onFallback, notifyError }: SettingsLoadHandlers,
	timeoutMs = SETTINGS_LOAD_TIMEOUT_MS,
): () => void {
	let isCancelled = false;

	const timeout = setTimeout(() => {
		onFallback();
		logger.error(
			`Settings did not load within ${timeoutMs} ms, using defaults`,
		);
	}, timeoutMs);

	settings.get().then(
		(loaded) => {
			if (isCancelled) return;

			clearTimeout(timeout);
			onLoaded(loaded);
		},
		(error: unknown) => {
			if (isCancelled) return;

			clearTimeout(timeout);
			onFallback();
			logger.error("Unable to load settings", error);

			try {
				notifyError(error);
			} catch (notifyFailure) {
				logger.error("Unable to show settings error", notifyFailure);
			}
		},
	);

	return () => {
		isCancelled = true;
		clearTimeout(timeout);
	};
}
