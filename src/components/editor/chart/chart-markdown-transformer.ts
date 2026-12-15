import type { MultilineElementTransformer } from "@lexical/markdown";
import { $createChartNode, $isChartNode, ChartNode } from "./chart-node";
import { parseChart } from "./chart-types";

export const CHART_TRANSFORMER: MultilineElementTransformer = {
  type: "multiline-element",
  dependencies: [ChartNode],
  regExpStart: /^```chart\s*$/i,
  regExpEnd: /^```\s*$/,
  export: (node) => {
    if (!$isChartNode(node)) {
      return null;
    }

    return ["```chart", JSON.stringify(node.getChart(), null, 2), "```"].join(
      "\n",
    );
  },
  replace: (rootNode, _children, _startMatch, _endMatch, linesInBetween) => {
    if (!linesInBetween) {
      return false;
    }

    const chart = parseChart(linesInBetween.join("\n"));
    if (!chart) return false;
    rootNode.append($createChartNode(chart));
    return true;
  },
};
