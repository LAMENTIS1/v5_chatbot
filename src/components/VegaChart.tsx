import { useEffect, useRef } from "react";
import embed from "vega-embed";

interface VegaChartProps {
  spec: any;
  onRenderComplete?: () => void;
}

export const VegaChart = ({ spec, onRenderComplete }: VegaChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current && spec) {
      embed(containerRef.current, spec, {
        actions: {
          export: true,
          source: false,
          compiled: false,
          editor: false,
        },
        renderer: "svg",
      })
        .then(() => {
          if (onRenderComplete) {
            onRenderComplete();
          }
        })
        .catch((error) => {
          console.error("Error rendering Vega chart:", error);
        });
    }
  }, [spec, onRenderComplete]);

  return <div ref={containerRef} className="w-full overflow-x-auto" />;
};
