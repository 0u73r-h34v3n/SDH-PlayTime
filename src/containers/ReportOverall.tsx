import { PanelSection } from "@decky/ui";
import { sortPlayedTime } from "@src/app/sortPlayTime";
import { SortBy, getSelectedSortOptionByKey } from "@src/app/sortPlayTime";
import { showGameOptionsContextMenu } from "@src/components/showOptionsMenu";
import { showSortTitlesContextMenu } from "@src/components/showSortTitlesContextMenu";
import logger from "@src/utils/logger";
import { useEffect, useMemo, useState } from "react";
import { ChartStyle } from "../app/settings";
import { GamesTimeBarView } from "../components/statistics/GamesTimeBarView";
import { PieView } from "../components/statistics/PieView";
import { useLocator } from "../locator";
import { $toggleUpdateInListeningComponents } from "@src/stores/ui";
import { t } from "@src/i18n";

export const ReportOverall = () => {
	const {
		reports,
		currentSettings,
		settings,
		setCurrentSettings,
		trackingService,
	} = useLocator();
	const [data, setData] = useState<GamePlaytimeDetails[]>([]);
	const [isLoading, setLoading] = useState<boolean>(false);
	const { selectedSortByOption } = currentSettings;

	const selectedSortOptionByKey =
		getSelectedSortOptionByKey(selectedSortByOption) || "MOST_PLAYED";
	const sortOptionName = SortBy[selectedSortOptionByKey].name;
	const sectionTitle = t("report.sortBy", { name: sortOptionName });

	useEffect(() => {
		return $toggleUpdateInListeningComponents.subscribe(() => {
			setLoading(true);

			reports
				.overallStatistics()
				.then((it) => {
					setData(it);
					setLoading(false);
				})
				.catch((error) => {
					logger.error(error);
					setLoading(false);
				});
		});
	}, [reports]);

	const sortedData = useMemo(
		() => sortPlayedTime(data, selectedSortByOption),
		[data, selectedSortByOption],
	);

	if (isLoading) {
		return <div>{t("common.loading")}</div>;
	}

	if (!data) {
		return <div>{t("common.errorLoadingData")}</div>;
	}

	const onOptionsPress = () => {
		showSortTitlesContextMenu({
			currentSettings,
			settings,
			setCurrentSettings,
		})();
	};

	const onMenuPress = (
		gameName: string,
		gameId: string,
		hasChecksumEnabled: boolean = false,
	) => {
		showGameOptionsContextMenu({
			gameName,
			gameId,
			hasChecksumEnabled,
			trackingService,
		})();
	};

	return (
		<div>
			<PanelSection title={sectionTitle}>
				<GamesTimeBarView
					data={sortedData}
					showCovers={true}
					onOptionsPress={onOptionsPress}
					onMenuPress={onMenuPress}
				/>

				{currentSettings.gameChartStyle === ChartStyle.PIE_AND_BARS && (
					<PieView statistics={data} />
				)}
			</PanelSection>
		</div>
	);
};
