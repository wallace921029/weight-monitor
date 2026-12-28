import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  useEffect,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { LiquidGlass } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

interface Props<T extends string> {
  items: readonly { value: T; label: ReactNode }[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
  // Navigation marks the current page instead of a pressed button
  navigation?: boolean;
  className?: string;
  itemClassName?: string;
}

// Segmented control with a drop of glass that flows to the selected item and
// can be dragged between items
export function LiquidTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  navigation,
  className,
  itemClassName,
}: Props<T>) {
  const selected = items.findIndex((item) => item.value === value);
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();

  // Position is measured in items
  const position = useSpring(Math.max(selected, 0), {
    stiffness: 380,
    damping: 30,
  });
  const velocity = useVelocity(position);
  // The drop stretches along its way, the faster the longer
  const stretch = useTransform(velocity, (speed) =>
    Math.min(Math.abs(speed) / 14, 0.45),
  );
  const scaleX = useTransform(stretch, (amount) => 1 + amount);
  const scaleY = useTransform(stretch, (amount) => 1 - amount * 0.45);
  const x = useTransform(position, (at) => `${at * 100}%`);

  useEffect(() => {
    if (selected < 0 || pressed) return;
    if (reducedMotion) position.jump(selected);
    else position.set(selected);
  }, [selected, pressed, position, reducedMotion]);

  function positionOf(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * items.length - 0.5;
    return Math.min(items.length - 1, Math.max(0, at));
  }

  return (
    <LiquidGlass className={cn("rounded-full p-1", className)}>
      <div
        role="group"
        aria-label={label}
        className="relative flex touch-pan-y select-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setPressed(true);
          position.set(positionOf(event));
        }}
        onPointerMove={(event) => {
          if (pressed) position.set(positionOf(event));
        }}
        onPointerUp={(event) => {
          if (!pressed) return;
          setPressed(false);
          onChange(items[Math.round(positionOf(event))].value);
        }}
        onPointerCancel={() => setPressed(false)}
      >
        {(selected >= 0 || pressed) && (
          <motion.span
            aria-hidden="true"
            className="absolute inset-y-0 left-0"
            style={{ width: `${100 / items.length}%`, x }}
          >
            <motion.span className="block size-full" style={{ scaleX, scaleY }}>
              <motion.span
                className="liquid-drop block size-full rounded-full"
                animate={{ scale: pressed ? 1.16 : 1 }}
                transition={{ type: "spring", bounce: 0.6, duration: 0.4 }}
              />
            </motion.span>
          </motion.span>
        )}

        {items.map((item, index) => (
          <button
            key={item.value}
            type="button"
            aria-current={
              navigation && index === selected ? "page" : undefined
            }
            aria-pressed={navigation ? undefined : index === selected}
            className={cn(
              "relative flex h-9 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full px-3 text-sm whitespace-nowrap text-muted-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              index === selected && "font-bold text-line",
              itemClassName,
            )}
            // Pointers are handled by the group, this is for the keyboard
            onClick={(event) => event.detail === 0 && onChange(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </LiquidGlass>
  );
}
