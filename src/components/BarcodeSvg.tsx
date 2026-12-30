import { useMemo } from 'react';
import { encodeBarcodeModules } from '../utils/barcode';

interface BarcodeSvgProps {
  value: string;
  height?: number;
  showText?: boolean;
  className?: string;
}

export function BarcodeSvg({
  value,
  height = 44,
  showText = true,
  className = 'w-full max-w-[220px] h-auto',
}: BarcodeSvgProps) {
  const { modules, text } = useMemo(
    () => encodeBarcodeModules(value),
    [value]
  );

  const quietZone = 8;
  const totalWidth = modules.length + quietZone * 2;
  const fontSize = 11;
  const textHeight = showText ? 14 : 0;
  const svgHeight = height + textHeight;

  const rects = useMemo(() => {
    const out: { x: number; w: number }[] = [];
    let i = 0;
    while (i < modules.length) {
      if (modules[i] === '1') {
        const start = i;
        while (i < modules.length && modules[i] === '1') i++;
        out.push({ x: start + quietZone, w: i - start });
      } else {
        i++;
      }
    }
    return out;
  }, [modules]);

  return (
    <svg
      viewBox={`0 0 ${totalWidth} ${svgHeight}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Barcode ${text}`}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect width={totalWidth} height={svgHeight} fill="#FFFFFF" />
      {rects.map((r) => (
        <rect
          key={r.x}
          x={r.x}
          y={0}
          width={r.w}
          height={height}
          fill="#111814"
        />
      ))}
      {showText && (
        <text
          x={totalWidth / 2}
          y={height + fontSize}
          textAnchor="middle"
          fill="#111814"
          fontSize={fontSize}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          letterSpacing="1"
        >
          {text}
        </text>
      )}
    </svg>
  );
}
