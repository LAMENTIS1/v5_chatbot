import { Message } from "./ChatInterface";
import { VegaChart } from "./VegaChart";
import { MarkdownMessage } from "./MarkdownMessage";
import { User, Bot } from "lucide-react";

interface MessageItemProps {
  message: Message;
  isStreaming?: boolean;
}

export const MessageItem = ({ message, isStreaming = false }: MessageItemProps) => {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-4 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
          <Bot className="h-5 w-5 text-primary-foreground" />
        </div>
      )}

      <div
        className={`flex flex-col gap-3 max-w-[80%] ${
          isUser
            ? "items-end"
            : "items-start"
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border"
          } ${isStreaming ? "animate-pulse" : ""}`}
        >
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          ) : (
            <div className="text-sm">
              <MarkdownMessage content={message.content} />
            </div>
          )}
        </div>

        {message.vegaSpec && !isStreaming && (
          <div className="w-full bg-card border border-border rounded-xl p-4 shadow-md space-y-3">
            {message.chartMetadata?.title && (
              <div>
                <h3 className="text-base font-semibold">
                  {message.chartMetadata.title}
                </h3>
                {message.chartMetadata.description && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {message.chartMetadata.description}
                  </p>
                )}
              </div>
            )}
            <VegaChart spec={message.vegaSpec} />
            {message.chartMetadata?.insight && (
              <p className="text-sm font-medium">
                Insight: {message.chartMetadata.insight}
              </p>
            )}
          </div>
        )}

        <span className="text-xs text-muted-foreground px-2">
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent flex items-center justify-center">
          <User className="h-5 w-5 text-accent-foreground" />
        </div>
      )}
    </div>
  );
};
