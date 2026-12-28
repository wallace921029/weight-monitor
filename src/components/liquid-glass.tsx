import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { cn } from "@/lib/utils";

// Only Chromium renders SVG filters in backdrop-filter. Other browsers would
// drop the whole declaration, so they keep the plain frosted style.
const refracts = /Chrome\//.test(navigator.userAgent);

// Red and blue encode how far each pixel is bent horizontally and vertically.
// The neutral grey centre leaves only a rim that refracts like a lens.
function displacementMap(width: number, height: number) {
  const radius = height / 2;
  const rim = Math.min(width, height) * 0.14;
  const shape = `width="${width}" height="${height}" rx="${radius}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <linearGradient id="r" x1="1" x2="0" y1="0" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="red"/></linearGradient>
    <linearGradient id="b" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="blue"/></linearGradient>
    <rect width="${width}" height="${height}" fill="#000"/>
    <rect ${shape} fill="url(#r)"/>
    <rect ${shape} fill="url(#b)" style="mix-blend-mode:difference"/>
    <rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" rx="${radius}" fill="#808080" fill-opacity="0.93" style="filter:blur(${rim}px)"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function LiquidGlass({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  const id = `liquid-${useId().replace(/\W/g, "")}`;
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!refracts) return;
    const element = ref.current!;
    const observer = new ResizeObserver(() =>
      setSize({ width: element.offsetWidth, height: element.offsetHeight }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const active = size.width > 0;

  return (
    <div
      {...props}
      ref={ref}
      className={cn("liquid-glass", className)}
      style={
        active
          ? { backdropFilter: `url(#${id}) blur(6px) saturate(1.8)` }
          : undefined
      }
    >
      {active && (
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <filter id={id} colorInterpolationFilters="sRGB">
            <feImage
              href={displacementMap(size.width, size.height)}
              x="0"
              y="0"
              width={size.width}
              height={size.height}
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={-48}
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
