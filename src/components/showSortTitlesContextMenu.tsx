import { Menu, MenuItem, showContextMenu } from "@decky/ui";
import {
	SortBy,
	type SortByObjectKeys,
	getSelectedSortOptionByKey,
} from "@src/app/sortPlayTime";
import logger from "@src/utils/logger";
import type { Locator } from "@src/app/system";

type ShowSortTitlesContextMenuProperties = {
	currentSettings: Locator["currentSettings"];
	settings: Locator["settings"];
	setCurrentSettings: Locator["setCurrentSettings"];
};

export function showSortTitlesContextMenu({
	currentSettings,
	settings,
	setCurrentSettings,
}: ShowSortTitlesContextMenuProperties) {
	return () => {
		const objectKeys = Object.keys(
			SortBy,
		) as unknown as Array<SortByObjectKeys>;

		const selectedOption = getSelectedSortOptionByKey(
			currentSettings.selectedSortByOption,
		);

		showContextMenu(
			<Menu label="Sort titles">
				{objectKeys.map((key) => {
					return (
						<MenuItem
							key={SortBy[key].key}
							onSelected={() => {
								settings
									.update({ selectedSortByOption: SortBy[key].key })
									.then(setCurrentSettings)
									.catch((error: unknown) => {
										logger.error("Unable to save sort order", error);
									});
							}}
							disabled={key === selectedOption}
						>
							{SortBy[key].name}
						</MenuItem>
					);
				})}
			</Menu>,
		);
	};
}
