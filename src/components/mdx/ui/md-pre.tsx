import { ChartRenderer } from "@/components/editor/chart/lazy-chart";
import { parseChart } from "@/components/editor/chart/chart-types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import themeSchema from "@/constants/prism.data";
import { Highlight, type Language } from "prism-react-renderer";
import { Children, isValidElement, type FC } from "react";
import HighlightCodeSnippet from "../code-snippet";
import { CopyCode } from "../copy-code";

type MdPreProps = React.HTMLAttributes<HTMLPreElement>;

const LANG_RE = /language-(\w+)/;

function getLanguage(className?: string): Language {
  const language = className?.match(LANG_RE)?.[1] ?? "text";
  if (language === "ts" || language === "typescript") return "tsx";
  if (language === "js" || language === "javascript") return "jsx";
  if (language === "sh") return "bash";
  return language;
}

export const MdPre: FC<MdPreProps> = ({ children }) => {
  const child = Children.toArray(children).find((element) =>
    isValidElement<React.ComponentProps<"code">>(element),
  );
  const language = getLanguage(child?.props.className);
  const code = Children.toArray(child?.props.children)
    .join("")
    .replace(/\n$/, "");
  const chart = language === "chart" ? parseChart(code) : null;
  if (chart) {
    return <ChartRenderer chart={chart} isAnimationActive={false} />;
  }
  return (
    <div className="w-full my-4 flex justify-center relative overflow-y-hidden">
      <CopyCode
        data={code}
        variant="ghost"
        className="absolute z-20 top-4 right-4 text-muted"
      />
      <ScrollArea
        className="rounded-xl border shadow-xl relative w-full max-w-full [&>[data-slot=scroll-area-viewport]]:max-h-[560px]"
        style={{
          backgroundColor: "oklch(0.141 0.005 285.823)",
        }}
      >
        <Highlight theme={themeSchema} code={code} language={language}>
          {({ style, tokens, getLineProps, getTokenProps }) => {
            return (
              <pre
                style={style}
                className="font-secondary md:px-8 -mt-1 p-6 text-sm whitespace-pre"
              >
                <HighlightCodeSnippet
                  getLineProps={getLineProps}
                  getTokenProps={getTokenProps}
                  tokens={tokens}
                />
              </pre>
            );
          }}
        </Highlight>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
};
