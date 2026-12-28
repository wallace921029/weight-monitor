import { motion } from "motion/react";
import { useState } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { UserAvatar } from "@/components/user-avatar";
import { BMI_CATEGORIES, bmiCategory } from "@/lib/bmi";
import { useMessages } from "@/lib/i18n";
import type { PlazaEntry } from "@/lib/plaza";
import { cn } from "@/lib/utils";

// Beyond this many, a bar per BMI unit replaces the avatar of each member
const AVATAR_LIMIT = 20;
const AVATAR_SIZE = 36;
// The share of the width an avatar takes on a narrow phone
const AVATAR_GAP = 12;
const BARS_HEIGHT = 140;

type Member = PlazaEntry & { bmi: number };

interface ChartProps {
  // Sorted by BMI
  members: Member[];
  // Whole numbers around every member
  min: number;
  max: number;
}

const positionIn =
  ({ min, max }: ChartProps) =>
  (bmi: number) =>
    ((bmi - min) / (max - min)) * 100;

export function BmiDistribution({ entries }: { entries: PlazaEntry[] }) {
  const t = useMessages();
  const members = entries
    .filter((entry): entry is Member => entry.bmi !== null)
    .sort((a, b) => a.bmi - b.bmi);

  if (members.length === 0) return null;

  // Widened for members beyond the usual ends of the scale
  const chart = {
    members,
    min: Math.min(BMI_CATEGORIES[0].from, Math.floor(members[0].bmi - 0.5)),
    max: Math.max(
      BMI_CATEGORIES.at(-1)!.to,
      Math.ceil(members.at(-1)!.bmi + 0.5),
    ),
  };
  const many = members.length > AVATAR_LIMIT;

  const counts = BMI_CATEGORIES.map((item) => ({
    key: item.key,
    count: members.filter((member) => bmiCategory(member.bmi) === item).length,
  })).filter((item) => item.count > 0);
  const missing = entries.length - members.length;

  return (
    <section aria-label={t.plaza.distribution}>
      {many ? <Histogram {...chart} /> : <Avatars {...chart} />}

      <p className="mt-4 text-center text-sm text-muted-foreground">
        {counts
          .map(({ key, count }) =>
            many
              ? t.plaza.countShare(
                  t.bmi.categories[key],
                  count,
                  Math.round((count / members.length) * 100),
                )
              : t.plaza.countIn(t.bmi.categories[key], count),
          )
          .join(" · ")}
      </p>
      {missing > 0 && (
        <p className="mt-1 text-center text-xs text-muted-foreground">
          {t.plaza.withoutBmi(missing)}
        </p>
      )}
    </section>
  );
}

// Every member sits above their own BMI
function Avatars(props: ChartProps) {
  const { members } = props;
  const t = useMessages();
  const [chosen, setChosen] = useState<string | null>(null);
  const position = positionIn(props);

  const selected =
    members.find((member) => member.nickname === chosen) ??
    members.find((member) => member.isMe) ??
    members[0];
  const category = bmiCategory(selected.bmi);

  // Close values are stacked: each goes to the lowest row with room for it
  const rows: number[] = [];
  const placed = members.map((member) => {
    const x = position(member.bmi);
    let row = rows.findIndex((last) => x - last >= AVATAR_GAP);
    if (row < 0) row = rows.length;
    rows[row] = x;
    return { ...member, x, row };
  });
  const bottomOf = (row: number) => row * (AVATAR_SIZE + 4) + 8;
  const selectedAt = placed.find(
    (member) => member.nickname === selected.nickname,
  )!;

  return (
    <>
      <div className="flex flex-col items-center gap-1">
        <p className="text-4xl leading-none font-extrabold italic tabular-nums">
          <AnimatedNumber value={selected.bmi} />
        </p>
        <p className="flex max-w-full items-center gap-2 text-sm">
          <span className="truncate font-semibold">{selected.nickname}</span>
          {selected.isMe && (
            <span className="font-bold text-line">{t.plaza.me}</span>
          )}
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 font-medium",
              category.badge,
            )}
          >
            {t.bmi.categories[category.key]}
          </span>
        </p>
      </div>

      {/* The padding keeps the outermost avatars inside the page */}
      <div className="mt-4 px-4">
        <div
          className="relative"
          style={{ height: bottomOf(rows.length) + 4 }}
        >
          <motion.span
            aria-hidden="true"
            className="absolute bottom-0 w-px bg-foreground/30"
            initial={false}
            animate={{
              left: `${selectedAt.x}%`,
              height: bottomOf(selectedAt.row),
            }}
          />
          {placed.map((member, index) => {
            const active = member.nickname === selected.nickname;
            return (
              <motion.button
                key={member.nickname}
                type="button"
                aria-label={`${member.nickname} BMI ${member.bmi.toFixed(1)}`}
                aria-pressed={active}
                className={cn(
                  "absolute rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active && "z-10",
                )}
                style={{
                  left: `${member.x}%`,
                  bottom: bottomOf(member.row),
                  marginLeft: -AVATAR_SIZE / 2,
                }}
                initial={{ opacity: 0, y: -48 }}
                animate={{ opacity: 1, y: 0, scale: active ? 1.15 : 1 }}
                whileTap={{ scale: 0.9 }}
                transition={{
                  type: "spring",
                  bounce: 0.5,
                  delay: chosen ? 0 : Math.min(index, 12) * 0.08,
                }}
                onClick={() => setChosen(member.nickname)}
              >
                <UserAvatar
                  name={member.nickname}
                  className={cn(
                    "size-9 text-sm ring-2 ring-background",
                    member.isMe && "ring-line",
                    active && "ring-foreground",
                  )}
                />
              </motion.button>
            );
          })}
        </div>
        <Scale {...props} active={category.key} />
      </div>
    </>
  );
}

// How many members fall into each BMI unit, without naming them
function Histogram(props: ChartProps) {
  const { members, min, max } = props;
  const t = useMessages();
  const [chosen, setChosen] = useState<number | null>(null);
  const position = positionIn(props);
  const me = members.find((member) => member.isMe);

  const bins = Array.from({ length: max - min }, (_, index) => {
    const from = min + index;
    const inside = members.filter((member) => Math.floor(member.bmi) === from);
    return {
      from,
      count: inside.length,
      // 18.5 splits a bar into two categories
      parts: BMI_CATEGORIES.map((item) => ({
        key: item.key,
        bar: item.bar,
        count: inside.filter((member) => bmiCategory(member.bmi) === item)
          .length,
      })).filter((part) => part.count > 0),
    };
  }).filter((bin) => bin.count > 0);

  const tallest = Math.max(...bins.map((bin) => bin.count));
  const mine = me ? Math.floor(me.bmi) : null;
  const selected =
    bins.find((bin) => bin.from === (chosen ?? mine)) ??
    bins.find((bin) => bin.count === tallest)!;
  const heightOf = (count: number) =>
    Math.max(6, (count / tallest) * BARS_HEIGHT);
  const width = 100 / (max - min);
  const heightAt = (from: number) => {
    const bin = bins.find((item) => item.from === from);
    return bin ? heightOf(bin.count) : 0;
  };
  // The avatar is wider than its bar, so it also stays above both neighbours
  const perch =
    mine === null
      ? 0
      : Math.max(heightAt(mine - 1), heightAt(mine), heightAt(mine + 1)) + 8;

  return (
    <>
      <div className="flex flex-col items-center gap-1">
        <p className="text-4xl leading-none font-extrabold italic tabular-nums">
          {t.plaza.people(selected.count)}
        </p>
        <p className="text-sm font-semibold tabular-nums">
          {t.plaza.bin(
            selected.from,
            (selected.from + 0.9).toFixed(1),
            Math.round((selected.count / members.length) * 100),
          )}
        </p>
        {/* Keeps its line, so that the chart does not jump between bars */}
        <p className="min-h-5 text-sm font-bold text-line">
          {selected.from === mine && t.plaza.withYou(me!.bmi.toFixed(1))}
        </p>
      </div>

      <div className="mt-3 px-4">
        <div
          className="relative"
          // Room above the tallest bar for the own avatar
          style={{ height: BARS_HEIGHT + 44 }}
        >
          {bins.map((bin, index) => {
            const active = bin === selected;
            return (
              <button
                key={bin.from}
                type="button"
                aria-label={`BMI ${bin.from}: ${t.plaza.people(bin.count)}`}
                aria-pressed={active}
                // The whole column is the target, short bars are hard to hit
                className="absolute inset-y-0 flex flex-col justify-end rounded-md px-px pb-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                style={{ left: `${position(bin.from)}%`, width: `${width}%` }}
                onClick={() => setChosen(bin.from)}
              >
                <motion.span
                  className={cn(
                    "flex w-full flex-col-reverse overflow-hidden rounded-t-md transition-opacity",
                    !active && "opacity-45",
                  )}
                  initial={{ height: 0 }}
                  animate={{ height: heightOf(bin.count) }}
                  transition={{
                    type: "spring",
                    bounce: 0.3,
                    delay: Math.min(index, 12) * 0.04,
                  }}
                >
                  {bin.parts.map((part) => (
                    <span
                      key={part.key}
                      className={part.bar}
                      style={{ flexGrow: part.count }}
                    />
                  ))}
                </motion.span>
              </button>
            );
          })}
          {me && (
            <>
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute w-px bg-line"
                style={{
                  left: `${position(mine!) + width / 2}%`,
                  bottom: heightAt(mine!) + 4,
                }}
                initial={{ height: 0 }}
                animate={{ height: perch - heightAt(mine!) - 4 }}
              />
              <motion.span
                className="pointer-events-none absolute -ml-4"
                style={{ left: `${position(mine!) + width / 2}%` }}
                initial={{ opacity: 0, bottom: BARS_HEIGHT + 8 }}
                animate={{ opacity: 1, bottom: perch + 4 }}
                transition={{ type: "spring", bounce: 0.5, delay: 0.3 }}
              >
                <UserAvatar
                  name={me.nickname}
                  className="size-8 text-xs ring-2 ring-line"
                />
              </motion.span>
            </>
          )}
        </div>
        <Scale {...props} />
      </div>
    </>
  );
}

// The categories along the bottom of a chart; one of them may be picked out
function Scale({
  active,
  ...props
}: ChartProps & { active?: (typeof BMI_CATEGORIES)[number]["key"] }) {
  const t = useMessages();
  const position = positionIn(props);
  const segments = BMI_CATEGORIES.map((item, index) => {
    const from = index === 0 ? props.min : item.from;
    const to = index === BMI_CATEGORIES.length - 1 ? props.max : item.to;
    return { ...item, width: `${position(to) - position(from)}%` };
  });

  return (
    <div aria-hidden="true">
      <div className="flex h-2">
        {segments.map(({ key, bar, width }) => (
          // The gap is padding, so that it does not shift the boundaries
          <span key={key} className="px-px" style={{ width }}>
            <span
              className={cn(
                "block h-full rounded-full transition-opacity",
                bar,
                active && key !== active && "opacity-35",
              )}
            />
          </span>
        ))}
      </div>
      <div className="relative h-4 text-[0.65rem] text-muted-foreground tabular-nums">
        {BMI_CATEGORIES.slice(1).map((item) => (
          <span
            key={item.key}
            className="absolute top-0.5 -translate-x-1/2"
            style={{ left: `${position(item.from)}%` }}
          >
            {item.from}
          </span>
        ))}
      </div>
      <div className="flex text-xs text-muted-foreground">
        {segments.map(({ key, width }) => (
          <span key={key} className="text-center" style={{ width }}>
            {t.bmi.axis[key]}
          </span>
        ))}
      </div>
    </div>
  );
}
