import { isNil } from "es-toolkit";

// This is Steam's embedded MobX API, not the API of an installed MobX package.
export interface MobxObservable<T> {
	observe_(
		listener: (change: { newValue: T; oldValue: T | undefined }) => void,
	): () => void;
}

// NOTE(ynhhoJ): https://github.com/FrogTheFrog/moondeck/blob/main/src/lib/appoverviewpatcher.ts#L122
function getMobxAdministrationSymbol(objectWithMobx: object): Nullable<symbol> {
	for (const symbol of Object.getOwnPropertySymbols(objectWithMobx)) {
		if (!symbol.description?.includes("mobx administration")) {
			continue;
		}

		return symbol;
	}

	return undefined;
}

export function getMobxObservable<T extends object, R>(
	steamObject: T,
	keyToObserve: string,
): MobxObservable<R> | undefined {
	const mobxSymbol = getMobxAdministrationSymbol(steamObject);

	if (isNil(mobxSymbol)) {
		return;
	}

	const administration = steamObject[mobxSymbol as keyof T] as unknown as {
		values_: ReadonlyMap<string, MobxObservable<R>>;
	};

	if (isNil(administration)) {
		return;
	}

	return administration.values_.get(keyToObserve);
}
