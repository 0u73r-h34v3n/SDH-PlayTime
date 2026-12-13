import { useEffect, useRef } from "react";
import {
	BarController,
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	LinearScale,
	Tooltip,
	PieController,
	ArcElement,
	Legend,
	type ChartType,
	type ChartData,
	type ChartOptions,
} from "chart.js";

ChartJS.register(
	BarController,
	BarElement,
	CategoryScale,
	LinearScale,
	Tooltip,
	PieController,
	ArcElement,
	Legend,
);

export const CHART_COLORS = {
	primary: "#008ADA",
	secondary: "#FFD500",
	grid: "rgba(255, 255, 255, 0.1)",
	text: "rgba(255, 255, 255, 0.7)",
	transparent: "rgba(0, 0, 0, 0)",
} as const;

export const DEFAULT_CHART_OPTIONS: ChartOptions = {
	responsive: true,
	maintainAspectRatio: false,
	animation: {
		duration: 300,
	},
} as const;

interface ChartProps<TType extends ChartType = ChartType> {
	type: TType;
	data: ChartData<TType>;
	options?: ChartOptions<TType>;
	style?: React.CSSProperties;
	height?: number;
}

export function Chart<TType extends ChartType = ChartType>({
	type,
	data,
	options,
	style,
	height = 300,
}: ChartProps<TType>) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const chartRef = useRef<ChartJS<TType> | null>(null);

	useEffect(() => {
		const chart = chartRef.current;
		const mergedOptions = {
			...DEFAULT_CHART_OPTIONS,
			...options,
		} as ChartOptions<TType>;

		if (chart && "type" in chart.config && chart.config.type === type) {
			chart.data = data;
			chart.options = mergedOptions;
			chart.update("none");
			return;
		}

		chart?.destroy();
		chartRef.current = null;
		const canvas = canvasRef.current;

		if (!canvas) {
			return;
		}

		const ctx = canvas.getContext("2d");

		if (!ctx) {
			return;
		}

		chartRef.current = new ChartJS(ctx, {
			type,
			data,
			options: mergedOptions,
		});
	}, [type, data, options]);

	useEffect(() => {
		return () => {
			chartRef.current?.destroy();
			chartRef.current = null;
		};
	}, []);

	return <canvas ref={canvasRef} style={style} height={height} />;
}
