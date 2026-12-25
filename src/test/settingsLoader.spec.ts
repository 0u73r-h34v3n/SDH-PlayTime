import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import type { PlayTimeSettings } from "@src/app/settings";
import { getErrorText, loadSettings } from "@src/app/settingsLoader";

const TIMEOUT_MS = 20;
const loaded = { coverScale: 1.5 } as PlayTimeSettings;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

describe("loadSettings", () => {
	let calls: string[];
	let consoleError: ReturnType<typeof spyOn>;
	let resolve: (settings: PlayTimeSettings) => void;
	let reject: (error: unknown) => void;

	function start(notifyError = () => {}): () => void {
		const pending = new Promise<PlayTimeSettings>(
			(resolvePending, rejectPending) => {
				resolve = resolvePending;
				reject = rejectPending;
			},
		);

		return loadSettings(
			{ get: () => pending },
			{
				onLoaded: (settings) => calls.push(`loaded ${settings.coverScale}`),
				onFallback: () => calls.push("fallback"),
				notifyError: () => {
					calls.push("notify");
					notifyError();
				},
			},
			TIMEOUT_MS,
		);
	}

	beforeEach(() => {
		calls = [];
		consoleError = spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		consoleError.mockRestore();
	});

	test("delivers settings without a fallback when they load in time", async () => {
		start();
		resolve(loaded);
		await wait(TIMEOUT_MS * 2);

		expect(calls).toEqual(["loaded 1.5"]);
	});

	test("falls back before reporting a failure", async () => {
		start();
		reject(new Error("Storage unavailable"));
		await wait(TIMEOUT_MS * 2);

		expect(calls).toEqual(["fallback", "notify"]);
		expect(consoleError).toHaveBeenCalledTimes(1);
	});

	test("survives a failing notification", async () => {
		start(() => {
			throw new Error("toaster broken");
		});
		reject("Storage unavailable");
		await wait(TIMEOUT_MS * 2);

		expect(calls).toEqual(["fallback", "notify"]);
		expect(consoleError).toHaveBeenCalledTimes(2);
	});

	test("falls back and logs on timeout, then applies late settings", async () => {
		start();
		await wait(TIMEOUT_MS * 2);

		expect(calls).toEqual(["fallback"]);
		expect(consoleError).toHaveBeenCalledTimes(1);

		resolve(loaded);
		await wait(0);

		expect(calls).toEqual(["fallback", "loaded 1.5"]);
	});

	test("ignores the timeout and late results after cancelling", async () => {
		start()();
		await wait(TIMEOUT_MS * 2);
		resolve(loaded);
		await wait(0);

		start()();
		reject(new Error("late"));
		await wait(0);

		expect(calls).toEqual([]);
		expect(consoleError).not.toHaveBeenCalled();
	});
});

describe("getErrorText", () => {
	test("extracts readable text from every rejection shape", () => {
		expect(getErrorText(new Error("broken"))).toBe("broken");
		expect(getErrorText({ result: 2, message: "broken" })).toBe("broken");
		expect(getErrorText("broken")).toBe("broken");
		expect(getErrorText({ result: 2, message: "" })).toBe(
			'{"result":2,"message":""}',
		);
		expect(getErrorText(undefined)).toBe("undefined");
	});
});
