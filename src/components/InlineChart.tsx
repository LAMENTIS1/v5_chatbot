import { VegaChart } from "./VegaChart";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface InlineChartProps {
  spec: any;
  title?: string;
  description?: string;
  insight?: string;
  type?: string;
  onRenderComplete?: () => void;
}

export const InlineChart = ({ spec, title, description, insight, type, onRenderComplete }: InlineChartProps) => {
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    setIsRendered(false);
  }, [spec]);

  const handleRenderComplete = () => {
    setIsRendered(true);
    if (onRenderComplete) {
      onRenderComplete();
    }
  };

  return (
    <div className="w-full bg-card border border-border rounded-xl p-4 shadow-md space-y-3 my-4">
      {title && (
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
      )}
      <div className="relative">
        <VegaChart spec={spec} onRenderComplete={handleRenderComplete} />
        {!isRendered && (
          <div
            className={cn(
              "absolute inset-0 flex items-center justify-center rounded-lg",
              "bg-background/70 backdrop-blur-sm"
            )}
          >
            <p className="text-center text-sm italic text-muted-foreground">
              Visualization in progress...
            </p>
          </div>
        )}
      </div>
      {insight && (
        <p className="text-sm font-medium">
          Insight: {insight}
        </p>
      )}
    </div>
  );
};