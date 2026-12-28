import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import dayjs from "dayjs";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import {
  earliestEditable,
  isEditable,
  type WeightRecord,
} from "@/lib/weights";
import { formatWeight } from "@/lib/format";
import { useMessages } from "@/lib/i18n";

interface FormProps {
  initialDate: string;
  records: WeightRecord[];
  onSave: (record: WeightRecord) => Promise<void>;
  onDelete: (date: string) => Promise<void>;
}

interface Props extends FormProps {
  open: boolean;
  session: number;
  onClose: () => void;
}

export function WeightEntry({ open, session, onClose, ...form }: Props) {
  const weightInput = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && onClose()}
      showSwipeHandle
    >
      <DrawerPrimitive.VirtualKeyboardProvider>
        <DrawerContent
          ref={popup}
          className="data-[swipe-direction=down]:rounded-t-3xl sm:mx-auto sm:max-w-md"
          // Focusing the input on touch screens would pop up the keyboard right away
          initialFocus={() =>
            matchMedia("(pointer: coarse)").matches
              ? popup.current
              : weightInput.current
          }
        >
          <EntryForm key={session} inputRef={weightInput} {...form} />
        </DrawerContent>
      </DrawerPrimitive.VirtualKeyboardProvider>
    </Drawer>
  );
}

function EntryForm({
  initialDate,
  records,
  onSave,
  onDelete,
  inputRef,
}: FormProps & { inputRef: RefObject<HTMLInputElement | null> }) {
  const [date, setDate] = useState(initialDate);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const t = useMessages();

  const existing = records.find((record) => record.date === date);
  const previous = records.findLast((record) => record.date < date);
  const value = draft ?? existing?.weight.toString() ?? "";
  const base = value ? Number(value) : previous?.weight;

  function step(delta: number) {
    setDraft(String(Math.round((base! + delta) * 100) / 100));
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    await action();
    setBusy(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    run(() => onSave({ date, weight: Number(value) }));
  }

  const stepClass = "size-12 shrink-0 rounded-full active:scale-85";

  return (
    <>
      <DrawerHeader className="text-center md:text-center">
        <DrawerTitle>
          {existing ? t.entry.edit : t.entry.add}
        </DrawerTitle>
      </DrawerHeader>

      <form
        className="flex flex-col gap-5 overflow-y-auto px-5 pt-4 pb-[calc(1.25rem+max(env(safe-area-inset-bottom),var(--drawer-keyboard-inset,0px)))]"
        onSubmit={handleSubmit}
      >
        <div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              className={stepClass}
              aria-label={t.entry.decrease}
              disabled={base === undefined}
              onClick={() => step(-0.1)}
            >
              <MinusIcon className="size-5" />
            </Button>
            <Input
              ref={inputRef}
              aria-label={t.entry.weight}
              type="number"
              inputMode="decimal"
              required
              min={20}
              max={500}
              step={0.01}
              placeholder={previous ? formatWeight(previous.weight) : "0.0"}
              value={value}
              onChange={(event) => setDraft(event.target.value)}
              className="h-20 [appearance:textfield] rounded-2xl text-center text-5xl font-semibold tabular-nums placeholder:text-muted-foreground/40 md:text-5xl [&::-webkit-inner-spin-button]:appearance-none"
            />
            <Button
              type="button"
              variant="secondary"
              className={stepClass}
              aria-label={t.entry.increase}
              disabled={base === undefined}
              onClick={() => step(0.1)}
            >
              <PlusIcon className="size-5" />
            </Button>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {t.entry.unit}
            {previous &&
              ` · ${t.entry.previous(formatWeight(previous.weight))}`}
          </p>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-2xl bg-muted py-2 pr-2 pl-4">
          <span className="font-medium">{t.entry.date}</span>
          <Input
            type="date"
            required
            min={earliestEditable()}
            max={dayjs().format("YYYY-MM-DD")}
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setDraft(null);
            }}
            className="h-10 w-44 rounded-xl border-0 bg-card"
          />
        </label>

        <Button
          type="submit"
          className="h-12 rounded-full text-base"
          disabled={busy}
        >
          {t.common.save}
        </Button>

        {existing && isEditable(date) && (
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="-mt-2 h-11 rounded-full text-destructive"
                  disabled={busy}
                />
              }
            >
              {t.entry.deleteButton}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t.entry.deleteTitle}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t.entry.deleteConfirm(date)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-11">
                  {t.common.cancel}
                </AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  className="h-11"
                  onClick={() => run(() => onDelete(date))}
                >
                  {t.common.delete}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </form>
    </>
  );
}
