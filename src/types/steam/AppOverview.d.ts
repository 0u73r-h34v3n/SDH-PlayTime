declare module "@decky/ui/dist/globals/steam-client/App" {
	interface SteamAppOverview {
		BHasObservables?: () => boolean;
		InitFromProto?: (proto: unknown) => void;
	}
}

export {};
