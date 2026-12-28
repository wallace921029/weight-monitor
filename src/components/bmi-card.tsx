import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { PencilIcon } from "lucide-react";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import { AnimatedChange } from "@/components/animated-number";
import { BmiGauge } from "@/components/bmi-gauge";
import { BmiGoal } from "@/components/bmi-goal";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { StatRow } from "@/components/stat-row";
import { calcBmi, healthyWeightRange } from "@/lib/bmi";
import { changeSince } from "@/lib/format";
import type { WeightRecord } from "@/lib/weights";

interface Props {
  height: number | null;
  records: WeightRecord[];
  onSave: (height: number) => Promise<boolean>;
}

export function BmiCard({ height, records, onSave }: Props) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  const bmiOf = (record: WeightRecord) => calcBmi(record.weight, height!);
  const latest = records.at(-1);
  const previous = records.at(-2);
  const bmi = height && latest ? bmiOf(latest) : null;
  const changes =
    bmi !== null && previous
      ? [
          { label: "比上次", change: bmi - bmiOf(previous) },
          { label: "近 30 天", change: changeSince(records, 30, bmiOf) },
          { label: "累计", change: bmi - bmiOf(records[0]) },
        ]
      : [];
  const [low, high] = height ? healthyWeightRange(height) : [];

  return (
    <section className="border-t pt-8">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">BMI</h2>
        {height && (
          <Button
            variant="ghost"
            className="-my-1 h-9 rounded-full text-muted-foreground"
            onClick={() => setOpen(true)}
          >
            身高 {height} cm
            <PencilIcon className="size-3.5" />
          </Button>
        )}
      </div>

      {!height ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">填写身高后即可查看 BMI</p>
          <Button
            className="h-10 rounded-full px-5"
            onClick={() => setOpen(true)}
          >
            填写身高
          </Button>
        </div>
      ) : (
        <>
          {bmi === null ? (
            <p className="mt-2 text-muted-foreground">记录体重后显示 BMI</p>
          ) : (
            <>
              <BmiGauge bmi={bmi} />

              <BmiGoal weight={latest!.weight} height={height} />

              {changes.length > 0 && (
                <StatRow
                  className="mt-6"
                  items={changes.map((item) => ({
                    label: `BMI ${item.label}`,
                    value: <AnimatedChange value={item.change} />,
                  }))}
                />
              )}
            </>
          )}
          <p className="mt-5 text-center text-sm text-muted-foreground">
            健康体重范围 {low!.toFixed(1)}–{high!.toFixed(1)} kg（中国标准）
          </p>
        </>
      )}

      <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
        <DrawerPrimitive.VirtualKeyboardProvider>
          <DrawerContent
            ref={popup}
            className="data-[swipe-direction=down]:rounded-t-3xl sm:mx-auto sm:max-w-md"
            initialFocus={() =>
              matchMedia("(pointer: coarse)").matches
                ? popup.current
                : input.current
            }
          >
            <HeightForm
              height={height}
              inputRef={input}
              onSave={async (value) => {
                if (await onSave(value)) setOpen(false);
              }}
            />
          </DrawerContent>
        </DrawerPrimitive.VirtualKeyboardProvider>
      </Drawer>
    </section>
  );
}

function HeightForm({
  height,
  inputRef,
  onSave,
}: {
  height: number | null;
  inputRef: RefObject<HTMLInputElement | null>;
  onSave: (height: number) => Promise<void>;
}) {
  const [value, setValue] = useState(height?.toString() ?? "");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    await onSave(Number(value));
    setBusy(false);
  }

  return (
    <>
      <DrawerHeader className="text-center md:text-center">
        <DrawerTitle>身高</DrawerTitle>
      </DrawerHeader>
      <form
        className="flex flex-col gap-5 overflow-y-auto px-5 pt-4 pb-[calc(1.25rem+max(env(safe-area-inset-bottom),var(--drawer-keyboard-inset,0px)))]"
        onSubmit={handleSubmit}
      >
        <div>
          <Input
            ref={inputRef}
            aria-label="身高 (cm)"
            type="number"
            inputMode="decimal"
            required
            min={50}
            max={250}
            step={0.1}
            placeholder="170"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="h-20 [appearance:textfield] rounded-2xl text-center text-5xl font-semibold tabular-nums placeholder:text-muted-foreground/40 md:text-5xl [&::-webkit-inner-spin-button]:appearance-none"
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">
            单位 cm
          </p>
        </div>
        <Button
          type="submit"
          className="h-12 rounded-full text-base"
          disabled={busy}
        >
          保存
        </Button>
      </form>
    </>
  );
}
