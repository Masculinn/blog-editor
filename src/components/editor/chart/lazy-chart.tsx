"use client";

import dynamic from "next/dynamic";

function ChartLoading() {
  return (
    <output className="p-4 text-sm text-muted-foreground">
      Loading chart...
    </output>
  );
}

export const ChartRenderer = dynamic(
  () => import("./chart-renderer").then((module) => module.ChartRenderer),
  { loading: ChartLoading },
);
export const EditChartDialog = dynamic(
  () => import("./chart-dialog").then((module) => module.EditChartDialog),
  { loading: ChartLoading },
);
export const InsertChartDialog = dynamic(
  () => import("./chart-dialog").then((module) => module.InsertChartDialog),
  { loading: ChartLoading },
);
