import type { Key, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { InlineChart } from "./InlineChart";

interface MarkdownMessageProps {
  content: string;
  inlineCharts?: Array<{
    id: string;
    spec: any;
    title?: string;
    description?: string;
    type?: string;
    insight?: string;
  }>;
}

const PLACEHOLDER_TEXT = "\uD83D\uDCCA Generating visualization...";

const parseVegaSpec = (raw: string) => {
  try {
    let jsonContent = raw.trim();
    if (jsonContent.startsWith("```json")) {
      jsonContent = jsonContent.substring(7);
    }
    if (jsonContent.startsWith("```") && !jsonContent.startsWith("```json")) {
      jsonContent = jsonContent.substring(3);
    }
    if (jsonContent.endsWith("```")) {
      jsonContent = jsonContent.substring(0, jsonContent.length - 3);
    }
    jsonContent = jsonContent.replace(/{{/g, "{").replace(/}}/g, "}").trim();
    return JSON.parse(jsonContent);
  } catch (error) {
    console.error("Failed to parse Vega-Lite spec in MarkdownMessage:", error);
    return null;
  }
};

type ContentPart =
  | { type: "markdown"; content: string }
  | { type: "chart"; content: string }
  | { type: "datastory"; tokens: DatastoryToken[] };

type DatastoryToken =
  | { type: "text"; content: string }
  | { type: "chart"; spec: any; caption?: string; insight?: string };

const splitContent = (content: string): ContentPart[] => {
  const parts: ContentPart[] = [];
  const blockRegex = /<(datastory|datastory_chart)>([\s\S]*?)<\/\1>/gi;
  let lastIndex = 0;
  let match;

  while ((match = blockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "markdown", content: content.substring(lastIndex, match.index) });
    }

    const blockType = match[1].toLowerCase();
    const blockContent = match[2];

    if (blockType === "datastory_chart") {
      parts.push({ type: "chart", content: blockContent });
    } else if (blockType === "datastory") {
      parts.push({ type: "datastory", tokens: parseDatastory(blockContent) });
    }

    lastIndex = blockRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    parts.push({ type: "markdown", content: content.substring(lastIndex) });
  }

  return parts;
};

const parseDatastory = (content: string): DatastoryToken[] => {
  const tokens: DatastoryToken[] = [];
  const tagRegex = /<(vegaspec|vega_spec|caption|summary|insight)>([\s\S]*?)<\/\1>/gi;
  let lastIndex = 0;
  let match;
  let lastChart: DatastoryToken & { type: "chart" } | null = null;

  while ((match = tagRegex.exec(content)) !== null) {
    const textSegment = content.substring(lastIndex, match.index);
    if (textSegment.trim()) {
      tokens.push({ type: "text", content: textSegment });
    }

    const tag = match[1].toLowerCase();
    const value = match[2].trim();

    if (tag === "vegaspec" || tag === "vega_spec") {
      const spec = parseVegaSpec(value);
      if (spec) {
        const chartToken: DatastoryToken & { type: "chart" } = {
          type: "chart",
          spec,
        };
        tokens.push(chartToken);
        lastChart = chartToken;
      } else {
        tokens.push({ type: "text", content: PLACEHOLDER_TEXT });
        lastChart = null;
      }
    } else if (tag === "caption" || tag === "summary") {
      if (lastChart) {
        lastChart.caption = value;
      } else if (value) {
        tokens.push({ type: "text", content: value });
      }
    } else if (tag === "insight") {
      if (lastChart) {
        lastChart.insight = value;
      } else if (value) {
        tokens.push({ type: "text", content: value });
      }
    }

    lastIndex = tagRegex.lastIndex;
  }

  const remaining = content.substring(lastIndex);
  if (remaining.trim()) {
    tokens.push({ type: "text", content: remaining });
  }

  return tokens;
};

const markdownComponents = {
  h1: ({ children }: { children: ReactNode }) => (
    <h1 className="text-xl font-bold mt-4 mb-2">{children}</h1>
  ),
  h2: ({ children }: { children: ReactNode }) => (
    <h2 className="text-lg font-semibold mt-3 mb-2">{children}</h2>
  ),
  h3: ({ children }: { children: ReactNode }) => (
    <h3 className="text-base font-semibold mt-2 mb-1">{children}</h3>
  ),
  p: ({ children }: { children: ReactNode }) => (
    <p className="mb-2 leading-relaxed">{children}</p>
  ),
  ul: ({ children }: { children: ReactNode }) => (
    <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>
  ),
  ol: ({ children }: { children: ReactNode }) => (
    <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>
  ),
  li: ({ children }: { children: ReactNode }) => <li className="ml-2">{children}</li>,
  code: ({ className, children }: { className?: string; children: ReactNode }) => {
    const isInline = !className;
    return isInline ? (
      <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>
    ) : (
      <code className="block bg-muted p-3 rounded-lg text-sm font-mono overflow-x-auto">{children}</code>
    );
  },
  pre: ({ children }: { children: ReactNode }) => <div className="my-2">{children}</div>,
  a: ({ href, children }: { href?: string; children: ReactNode }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary hover:underline"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }: { children: ReactNode }) => (
    <blockquote className="border-l-4 border-primary pl-4 italic my-2">{children}</blockquote>
  ),
  table: ({ children }: { children: ReactNode }) => (
    <div className="overflow-x-auto my-2">
      <table className="min-w-full border-collapse border border-border">{children}</table>
    </div>
  ),
  th: ({ children }: { children: ReactNode }) => (
    <th className="border border-border bg-muted px-3 py-2 text-left font-semibold">{children}</th>
  ),
  td: ({ children }: { children: ReactNode }) => (
    <td className="border border-border px-3 py-2">{children}</td>
  ),
};

const renderMarkdown = (content: string, key: Key) => (
  <ReactMarkdown key={key} remarkPlugins={[remarkGfm]} components={markdownComponents}>
    {content}
  </ReactMarkdown>
);

export const MarkdownMessage = ({ content }: MarkdownMessageProps) => {
    const parts = splitContent(content);

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none">
      {parts.map((part, idx) => {
        if (part.type === "markdown") {
          return renderMarkdown(part.content, idx);
        }

        if (part.type === "chart") {
          const vegaMatch = /<vega_spec>([\s\S]*?)<\/vega_spec>/i.exec(part.content);
          let vegaSpec = null;
          if (vegaMatch) {
            vegaSpec = parseVegaSpec(vegaMatch[1]);
          }

          return vegaSpec ? (
            <div key={idx} className="w-full bg-card border border-border rounded-xl p-4 shadow-md my-4">
              <InlineChart spec={vegaSpec} />
            </div>
          ) : null;
        }

        if (part.type === "datastory") {
          return (
            <div key={idx} className="space-y-4 my-4">
              {part.tokens.map((token, tokenIdx) => {
                if (token.type === "text") {
                  return renderMarkdown(token.content, `${idx}-text-${tokenIdx}`);
                }

                if (token.type === "chart" && token.spec) {
                  return (
                    <InlineChart
                      key={`${idx}-chart-${tokenIdx}`}
                      spec={token.spec}
                      description={token.caption}
                      insight={token.insight}
                    />
                  );
                }

                return null;
              })}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};