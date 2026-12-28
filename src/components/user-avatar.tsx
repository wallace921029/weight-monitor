import { cn } from "@/lib/utils";

const colors = [
  "bg-[#0fa968]",
  "bg-[#ff6b2c]",
  "bg-[#1e96e8]",
  "bg-[#f0527a]",
  "bg-[#e89500]",
  "bg-[#00a3a3]",
];

export function UserAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const code = [...name].reduce((sum, char) => sum + char.codePointAt(0)!, 0);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full font-bold text-white uppercase",
        colors[code % colors.length],
        className,
      )}
    >
      {[...name][0]}
    </span>
  );
}
