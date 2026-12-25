import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULTS, type PlayTimeSettings } from "./app/settings";
import { getErrorText, loadSettings } from "./app/settingsLoader";
import type { Locator, LocatorDependencies } from "./app/system";
import type { JSX } from "react";
import { toaster } from "@decky/api";

const LocatorContext = createContext<Locator | null>(null);

interface LocatorProviderProperties {
	children: JSX.Element;
}

export const LocatorProvider: React.FC<
	LocatorDependencies & LocatorProviderProperties
> = ({
	children,
	reports,
	settings,
	sessionPlayTime,
	timeManipulation,
	trackingService,
	associationService,
}) => {
	const [isLoaded, setIsLoaded] = useState(false);
	const [currentSettings, setCurrentSettings] =
		useState<PlayTimeSettings>(DEFAULTS);

	useEffect(() => {
		setIsLoaded(false);
		setCurrentSettings(DEFAULTS);

		return loadSettings(settings, {
			onLoaded: (loadedSettings) => {
				setCurrentSettings(loadedSettings);
				setIsLoaded(true);
			},
			onFallback: () => setIsLoaded(true),
			notifyError: (error) => {
				toaster.toast({
					title: "PlayTime: error",
					body: getErrorText(error),
				});
			},
		});
	}, [settings]);

	const locator: Locator = useMemo(
		() => ({
			reports,
			settings,
			sessionPlayTime,
			timeManipulation,
			trackingService,
			associationService,
			currentSettings,
			setCurrentSettings,
		}),
		[
			currentSettings,
			reports,
			settings,
			sessionPlayTime,
			timeManipulation,
			trackingService,
			associationService,
		],
	);

	if (!isLoaded) {
		return <div />;
	}

	return (
		<LocatorContext.Provider value={locator}>
			{children}
		</LocatorContext.Provider>
	);
};

export const useLocator = () => {
	const locator = useContext(LocatorContext);

	if (!locator) {
		throw new Error("Locator not found");
	}

	return locator;
};
