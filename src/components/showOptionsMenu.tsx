import { type FileSelectionType, openFilePicker, toaster } from "@decky/api";
import { Menu, MenuGroup, MenuItem, showContextMenu } from "@decky/ui";
import { Backend } from "@src/app/backend";
import { addGameChecksumByFile, addGameChecksumById } from "@src/app/games";
import { $toggleUpdateInListeningComponents } from "@src/stores/ui";
import { isNil } from "es-toolkit";
import { useEffect, useState } from "react";
import type { TrackingService } from "@src/app/tracking";
import { TRACKING_STATUS_OPTIONS } from "@src/pages/tracking/constants";
import { t } from "@src/i18n";
import type { TrackingStatus } from "@src/types/tracking";
import { getStatusLabel } from "@src/pages/tracking/utils";
import { AssociationService } from "@src/app/association";
import type { GameAssociationInfo } from "@src/types/association";

type ShowGameOptionsContextMenuProperties = {
	gameName: string;
	gameId: string;
	hasChecksumEnabled: boolean;
	trackingService: TrackingService;
};

type ChecksumOptionsMenuProperties = {
	gameName: string;
	gameId: string;
	hasChecksumEnabled: boolean;
};

async function linkToAnotherGameWithChecksum(
	childGameId: string,
	parentGameId: string,
) {
	await Backend.linkGameToGameWithChecksum(childGameId, parentGameId).then(
		() => {
			$toggleUpdateInListeningComponents.set(
				!$toggleUpdateInListeningComponents.get(),
			);
		},
	);
}

function showLinkToAnotherGameWithChecksumContextMenu(
	gameId: string,
	gameName: string,
	hasChecksum: boolean = false,
	gamesWithChecksums: Array<FileChecksum>,
) {
	if (hasChecksum) {
		toaster.toast({
			title: "PlayTime",
			body: t("checksum.alreadyLinked"),
		});

		return;
	}

	const gamesWhichChecksums = [];

	for (const gameWithChecksum of gamesWithChecksums) {
		gamesWhichChecksums.push({
			id: gameWithChecksum.game.id,
			name: gameWithChecksum.game.name,
		});
	}

	showContextMenu(
		<Menu label={`${gameName} (ID: ${gameId})`}>
			{gamesWhichChecksums.map((item) => {
				if (gameId === item.id) {
					return undefined;
				}

				return (
					<MenuItem
						key={item.id}
						onClick={() => linkToAnotherGameWithChecksum(gameId, item.id)}
					>
						{item.name} (ID: {item.id})
					</MenuItem>
				);
			})}
		</Menu>,
	);
}

function ChecksumOptionsMenu({
	gameName,
	gameId,
	hasChecksumEnabled,
}: ChecksumOptionsMenuProperties) {
	const [isLoading, setIsLoading] = useState(true);
	const [gamesWithChecksums, setGamesWithChecksum] = useState<
		Array<FileChecksum>
	>([]);
	const [currentGameChecksum, setCurrentGameChecksum] =
		useState<Nullable<FileChecksum>>(undefined);

	useEffect(() => {
		if (!hasChecksumEnabled) {
			return;
		}

		Backend.getGamesChecksum().then((response) => {
			const gameIdWithChecksum = response.find(
				(item) => item?.game.id === gameId,
			);

			if (!isNil(gameIdWithChecksum)) {
				setCurrentGameChecksum(gameIdWithChecksum);
			}

			setGamesWithChecksum(response);
			setIsLoading(false);
		});
	}, [hasChecksumEnabled, gameId]);

	if (!hasChecksumEnabled) {
		return undefined;
	}

	// NOTE(ynhhoJ): Only non-steam games have 10 number length of `ID`
	if (gameId.length < 10) {
		return undefined;
	}

	if (isLoading) {
		return <MenuItem disabled>{t("common.loading")}</MenuItem>;
	}

	const hasChecksum = !isNil(currentGameChecksum);

	return (
		<MenuGroup label={t("checksum.groupTitle")}>
			<MenuItem
				onClick={async () => {
					const path = await Backend.getDeckyHome();

					openFilePicker(
						// Decky's declaration-only const enum cannot be inlined by Vite.
						0 satisfies FileSelectionType.FILE,
						path,
						true,
						true,
						undefined,
						undefined,
						false,
						false,
					).then((val) => {
						addGameChecksumByFile({ id: gameId, name: gameName }, val.path);
					});
				}}
				disabled={hasChecksum}
			>
				{t("checksum.addByFile")}
			</MenuItem>

			<MenuItem
				onClick={() =>
					showLinkToAnotherGameWithChecksumContextMenu(
						gameId,
						gameName,
						hasChecksum,
						gamesWithChecksums,
					)
				}
				disabled={hasChecksum}
			>
				{t("checksum.linkToAnother")}
			</MenuItem>

			<MenuItem
				onClick={() => addGameChecksumById(gameId)}
				disabled={hasChecksum}
			>
				{t("checksum.addToDb")}
			</MenuItem>

			<MenuItem
				tone="destructive"
				disabled={!hasChecksum}
				onClick={() => {
					if (
						isNil(currentGameChecksum) ||
						isNil(currentGameChecksum?.checksum)
					) {
						return;
					}

					Backend.removeGameChecksum(
						gameId,
						currentGameChecksum?.checksum,
					).then(() => {
						$toggleUpdateInListeningComponents.set(
							!$toggleUpdateInListeningComponents.get(),
						);
					});
				}}
			>
				{t("checksum.removeGameChecksum")}
			</MenuItem>
		</MenuGroup>
	);
}

async function changeTrackingStatus(
	gameId: string,
	status: TrackingStatus,
	trackingService: TrackingService,
) {
	const success = await trackingService.setGameTrackingStatus(gameId, status);
	if (success) {
		toaster.toast({
			title: "PlayTime",
			body: t("tracking.updated", { status: getStatusLabel(status) }),
		});
		$toggleUpdateInListeningComponents.set(
			!$toggleUpdateInListeningComponents.get(),
		);
	} else {
		toaster.toast({
			title: "PlayTime",
			body: t("tracking.updateFailed"),
		});
	}
}

function GameTrackingMenu({
	gameId,
	trackingService,
}: {
	gameId: string;
	trackingService: TrackingService;
}) {
	const [isLoading, setIsLoading] = useState(true);
	const [currentStatus, setCurrentStatus] = useState<TrackingStatus>("default");

	useEffect(() => {
		trackingService.getGameTrackingStatus(gameId).then((status) => {
			setCurrentStatus(status);
			setIsLoading(false);
		});
	}, [gameId, trackingService]);

	if (isLoading) {
		return (
			<MenuGroup label={t("tracking.title")}>
				<MenuItem disabled>{t("common.loading")}</MenuItem>
			</MenuGroup>
		);
	}

	return (
		<MenuGroup label={t("tracking.title")}>
			{TRACKING_STATUS_OPTIONS.map((option) => (
				<MenuItem
					key={option.data}
					onClick={() =>
						changeTrackingStatus(gameId, option.data, trackingService)
					}
					disabled={currentStatus === option.data}
				>
					<div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
						<div style={{ color: option.color }}>{option.icon}</div>
						<div>
							<div style={{ color: option.color, fontWeight: 500 }}>
								{option.label}
								{currentStatus === option.data && t("common.currentSuffix")}
							</div>

							<div
								style={{
									fontSize: "11px",
									color: "#8b929a",
									marginTop: "2px",
								}}
							>
								{option.description}
							</div>
						</div>
					</div>
				</MenuItem>
			))}
		</MenuGroup>
	);
}

const associationService = new AssociationService();

async function createAssociation(
	parentGameId: string,
	childGameId: string,
	parentGameName: string,
) {
	const result = await associationService.createAssociation(
		parentGameId,
		childGameId,
	);

	if (result.success) {
		toaster.toast({
			title: "PlayTime",
			body: t("association.created", { game: parentGameName }),
		});

		$toggleUpdateInListeningComponents.set(
			!$toggleUpdateInListeningComponents.get(),
		);
	} else {
		toaster.toast({
			title: "PlayTime",
			body: result.error?.message ?? t("association.createFailedShort"),
		});
	}
}

async function removeAssociation(childGameId: string) {
	const result = await associationService.removeAssociation(childGameId);

	if (result.success) {
		toaster.toast({
			title: "PlayTime",
			body: t("association.removed"),
		});
		$toggleUpdateInListeningComponents.set(
			!$toggleUpdateInListeningComponents.get(),
		);
	} else {
		toaster.toast({
			title: "PlayTime",
			body: result.error?.message ?? t("association.removeFailed"),
		});
	}
}

function showSelectParentGameMenu(
	gameId: string,
	gameName: string,
	availableParents: Array<GameDictionary>,
) {
	showContextMenu(
		<Menu label={t("association.associateGameTo", { game: gameName })}>
			{availableParents.length === 0 ? (
				<MenuItem disabled>{t("association.noAvailableGames")}</MenuItem>
			) : (
				availableParents.map((item) => (
					<MenuItem
						key={item.game.id}
						onClick={() =>
							createAssociation(item.game.id, gameId, item.game.name)
						}
					>
						{item.game.name} (ID: {item.game.id})
					</MenuItem>
				))
			)}
		</Menu>,
	);
}

function GameAssociationMenu({
	gameId,
	gameName,
}: {
	gameId: string;
	gameName: string;
}) {
	const [isLoading, setIsLoading] = useState(true);
	const [associationInfo, setAssociationInfo] =
		useState<GameAssociationInfo>(null);
	const [availableParents, setAvailableParents] = useState<
		Array<GameDictionary>
	>([]);

	useEffect(() => {
		const loadData = async () => {
			const [info, games] = await Promise.all([
				associationService.getGameAssociation(gameId),
				Backend.getGamesDictionary(),
			]);

			setAssociationInfo(info);

			// Filter out the current game and games that are already children
			const filteredGames = games
				.filter((item) => item.game.id !== gameId)
				.sort((a, b) => a.game.name.localeCompare(b.game.name));
			setAvailableParents(filteredGames);
			setIsLoading(false);
		};

		loadData();
	}, [gameId]);

	if (isLoading) {
		return (
			<MenuGroup label={t("association.menuTitle")}>
				<MenuItem disabled>{t("common.loading")}</MenuItem>
			</MenuGroup>
		);
	}

	// If the game is already a child, show info and option to remove
	if (associationInfo?.role === "child") {
		return (
			<MenuGroup label={t("association.menuTitle")}>
				<MenuItem disabled>
					{t("association.associatedTo", {
						game: associationInfo.parentGameName,
					})}
				</MenuItem>

				<MenuItem tone="destructive" onClick={() => removeAssociation(gameId)}>
					{t("association.remove")}
				</MenuItem>
			</MenuGroup>
		);
	}

	// If the game is a parent, show its children
	if (associationInfo?.role === "parent") {
		return (
			<MenuGroup label={t("association.menuTitle")}>
				<MenuItem disabled>
					{t("association.parentOf", {
						count: associationInfo.children.length,
					})}
				</MenuItem>
				{associationInfo.children.map((child) => (
					<MenuItem key={child.gameId} disabled>
						— {child.gameName}
					</MenuItem>
				))}
			</MenuGroup>
		);
	}

	// Game has no association, allow creating one
	return (
		<MenuGroup label={t("association.menuTitle")}>
			<MenuItem
				onClick={() =>
					showSelectParentGameMenu(gameId, gameName, availableParents)
				}
			>
				{t("association.associateToParent")}
			</MenuItem>
		</MenuGroup>
	);
}

export function showGameOptionsContextMenu({
	gameName,
	gameId,
	hasChecksumEnabled,
	trackingService,
}: ShowGameOptionsContextMenuProperties) {
	return () => {
		showContextMenu(
			<Menu label={`${gameName} (ID: ${gameId})`}>
				<ChecksumOptionsMenu
					hasChecksumEnabled={hasChecksumEnabled}
					gameId={gameId}
					gameName={gameName}
				/>
				<GameTrackingMenu gameId={gameId} trackingService={trackingService} />
				<GameAssociationMenu gameId={gameId} gameName={gameName} />
				<MenuItem disabled>{t("common.soon")}</MenuItem>
			</Menu>,
		);
	};
}
