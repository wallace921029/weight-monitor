import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { WeightEntry } from "@/components/weight-entry";
import { WeightHistory } from "@/components/weight-history";
import { useWeightRecords } from "@/hooks/use-weight-records";
import { useMessages } from "@/lib/i18n";

export default function HistoryPage() {
  const { records, failed, load, openEntry, entry } = useWeightRecords();
  const t = useMessages();

  return (
    <main className="mx-auto max-w-lg px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-8">
      <PageHeader
        title={t.history.title}
        description={t.history.locked}
        parent="/"
      />

      {records === null ? (
        failed ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <p className="text-muted-foreground">{t.home.offline}</p>
            <Button className="h-11 rounded-full px-6" onClick={load}>
              {t.common.retry}
            </Button>
          </div>
        ) : (
          <Spinner className="mx-auto my-20 size-6 text-line" />
        )
      ) : (
        <>
          {records.length === 0 ? (
            <p className="py-20 text-center text-muted-foreground">
              {t.history.empty}
            </p>
          ) : (
            <WeightHistory records={records} onSelect={openEntry} />
          )}
          <WeightEntry records={records} {...entry} />
        </>
      )}
    </main>
  );
}
