import { useState, useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageList } from "./MessageList";
import { ConfigPanel, ChatConfig } from "./ConfigPanel";
import { toast } from "sonner";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  vegaSpec?: any;
  chartMetadata?: {
    title?: string;
    description?: string;
    type?: string;
    insight?: string;
  };
  timestamp: Date;
}

interface StreamEvent {
  event: string;
  data: any;
}

export const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamingContent, setCurrentStreamingContent] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentMessageIdRef = useRef<string>("");
  const [config, setConfig] = useState<ChatConfig>({
    userLoginId: "3391e9e1-7b1f-44d0-a900-addca4df842b",
    orgId: "org_67890",
    filePaths: [
      "3391e9e1-7b1f-44d0-a900-addca4df842b/files/datasets/healthcare-dataset-stroke-data.csv",
    ],
    token: "user_auth_token_ABC123",
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, currentStreamingContent]);

  const parseVegaContent = (content: string) => {
    try {
      let jsonContent = content.trim();
      if (jsonContent.startsWith("```json")) {
        jsonContent = jsonContent.substring(7);
      }
      if (jsonContent.startsWith("```")) {
        jsonContent = jsonContent.substring(3);
      }
      if (jsonContent.endsWith("```")) {
        jsonContent = jsonContent.substring(0, jsonContent.length - 3);
      }

      jsonContent = jsonContent.replace(/{{/g, "{").replace(/}}/g, "}").trim();

      const parsed = JSON.parse(jsonContent);
      console.log("Successfully parsed Vega spec:", parsed);
      return parsed;
    } catch (error) {
      console.error("Failed to parse Vega spec:", error);
      console.error("Vega content:", content);
      toast.error("Received an invalid Vega specification.");
      return null;
    }
  };

  const extractStructuredContent = (
    text: string
  ): {
    cleanText: string;
    vegaSpec: any;
    chartMetadata?: Message["chartMetadata"];
  } => {
    let workingText = text;
    let vegaSpec: any = null;
    let chartMetadata: Message["chartMetadata"] | undefined;

    const hasInlineVisualization = /<datastory(?:_chart)?[\s>]/i.test(text);
    if (hasInlineVisualization) {
      return { cleanText: workingText, vegaSpec: null, chartMetadata: undefined };
    }

    const datastoryMatch = /<datastory_chart>([\s\S]*?)<\/datastory_chart>/i.exec(text);

    if (datastoryMatch) {
      const datastoryContent = datastoryMatch[1];
      workingText = (
        text.substring(0, datastoryMatch.index) +
        text.substring(datastoryMatch.index + datastoryMatch[0].length)
      ).trim();

      const extractTagContent = (tag: string) => {
        const pattern = new RegExp(
          String.raw`<${tag}>([\s\S]*?)<\/${tag}>`,
          "i"
        );
        const match = pattern.exec(datastoryContent);
        return match ? match[1].trim() : undefined;
      };

      chartMetadata = {
        title: extractTagContent("chart_title"),
        description: extractTagContent("chart_description"),
        type: extractTagContent("chart_type"),
        insight: extractTagContent("chart_insight"),
      };

      const vegaContent = extractTagContent("vega_spec");
      if (vegaContent) {
        const parsedSpec = parseVegaContent(vegaContent);
        if (parsedSpec) {
          vegaSpec = parsedSpec;
        }
      }
    } else {
      const vegaMatch = /<vega_spec>([\s\S]*?)<\/vega_spec>/i.exec(text);
      if (vegaMatch) {
        const vegaContent = vegaMatch[1];
        workingText = (
          text.substring(0, vegaMatch.index) +
          text.substring(vegaMatch.index + vegaMatch[0].length)
        ).trim();

        const parsedSpec = parseVegaContent(vegaContent);
        if (parsedSpec) {
          vegaSpec = parsedSpec;
        }
      }
    }

    return { cleanText: workingText, vegaSpec, chartMetadata };
  };

const maskDatastoryBlocks = (input: string) => {
  const openTag = "<datastory>";
  const closeTag = "</datastory>";
  let cursor = 0;
  let output = "";

  while (cursor < input.length) {
    const startIdx = input.indexOf(openTag, cursor);
    if (startIdx === -1) {
      output += input.substring(cursor);
      break;
    }

    output += input.substring(cursor, startIdx);
    const endIdx = input.indexOf(closeTag, startIdx + openTag.length);

    output += "\uD83D\uDCCA Generating visualization...";

    if (endIdx === -1) {
      break;
    }

    cursor = endIdx + closeTag.length;
  }

  return output;
};

  const handleStream = async (query: string) => {
    setIsStreaming(true);
    setCurrentStreamingContent("");
    currentMessageIdRef.current = crypto.randomUUID();

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: query,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);

    try {
      const response = await fetch(
        "https://srivatsavdamaraju-mvp-2-0-deploy-all-apis.hf.space/main_chatbot/v5/chat/stream",
        {
          method: "POST",
          headers: {
            accept: "*/*",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_login_id: config.userLoginId,
            session_id: crypto.randomUUID(),
            query: query,
            org_id: config.orgId,
            metadata: {
              file_paths: config.filePaths,
            },
            author: {
              role: "user",
            },
            create_time: new Date().toISOString(),
            token: config.token,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("Response body is not readable");
      }

      let accumulatedContent = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataContent = line.substring(6).trim();
            
            // Skip [DONE] marker
            if (dataContent === "[DONE]") {
              continue;
            }

            try {
              const jsonData = JSON.parse(dataContent);

              if (jsonData.event === "content_delta" && jsonData.data?.content?.parts) {
                const parts = jsonData.data.content.parts;
                for (const part of parts) {
                  accumulatedContent += part;

                  setCurrentStreamingContent(maskDatastoryBlocks(accumulatedContent));
                }
              }
            } catch (error) {
              console.error("Error parsing JSON:", error);
            }
          }
        }
      }

      const { cleanText, vegaSpec, chartMetadata } = extractStructuredContent(accumulatedContent);

      const assistantMessage: Message = {
        id: currentMessageIdRef.current,
        role: "assistant",
        content: cleanText,
        vegaSpec: vegaSpec,
        chartMetadata,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setCurrentStreamingContent("");
    } catch (error) {
      console.error("Streaming error:", error);
      toast.error("Failed to connect to the server. Please try again.");
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isStreaming) return;

    const query = input.trim();
    setInput("");
    await handleStream(query);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              AI Data Analytics Chat
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ask questions and visualize your data in real-time
            </p>
          </div>
          <ConfigPanel config={config} onConfigChange={setConfig} />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <MessageList
            messages={messages}
            currentStreamingContent={currentStreamingContent}
            isStreaming={isStreaming}
          />
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="border-t border-border bg-card px-4 py-4">
        <div className="max-w-4xl mx-auto flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask a question about your data..."
            className="min-h-[60px] max-h-[120px] resize-none"
            disabled={isStreaming}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!input.trim() || isStreaming}
            size="lg"
            className="px-6"
          >
            {isStreaming ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
