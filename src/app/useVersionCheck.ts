import { useEffect, useState } from "react";
import { useLocator } from "@src/locator";
import logger from "@src/utils/logger";

/**
 * Hook to manage version checking and changelog visibility
 * Returns whether the changelog button should be shown and a function to mark it as seen
 */
export function useVersionCheck() {
	const { settings } = useLocator();
	const [showChangelogButton, setShowChangelogButton] = useState(false);

	useEffect(() => {
		settings
			.isVersionNew()
			.then((isNew) => {
				setShowChangelogButton(isNew);
			})
			.catch((error: unknown) => {
				logger.error("Unable to check for a new version", error);
			});
	}, [settings]);

	const markVersionAsSeen = async () => {
		try {
			await settings.markVersionAsSeen();
			setShowChangelogButton(false);
		} catch (error) {
			logger.error("Unable to mark version as seen", error);
		}
	};

	return {
		showChangelogButton,
		markVersionAsSeen,
	};
}
