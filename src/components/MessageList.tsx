import { Message } from "./ChatInterface";
import { MessageItem } from "./MessageItem";
import { Loader2 } from "lucide-react";

interface MessageListProps {
  messages: Message[];
  currentStreamingContent: string;
  isStreaming: boolean;
}

export const MessageList = ({
  messages,
  currentStreamingContent,
  isStreaming,
}: MessageListProps) => {
  return (
    <>
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
      
      {isStreaming && currentStreamingContent && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <MessageItem
            message={{
              id: "streaming",
              role: "assistant",
              content: currentStreamingContent,
              timestamp: new Date(),
            }}
            isStreaming={true}
          />
        </div>
      )}

      {isStreaming && !currentStreamingContent && (
        <div className="flex items-center gap-2 text-muted-foreground animate-pulse">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">AI is thinking...</span>
        </div>
      )}
    </>
  );
};
