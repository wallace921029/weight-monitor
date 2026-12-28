import { ChevronLeftIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/lib/i18n";

interface Props {
  title: string;
  description?: string;
  // Where back leads when the page was opened directly
  parent: string;
}

// Heading of a page under one of the tabs
export function PageHeader({ title, description, parent }: Props) {
  const navigate = useNavigate();
  const t = useMessages();

  function goBack() {
    // Opened directly, there is no page of the app to go back to
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(parent);
  }

  return (
    <header className="flex items-center gap-1">
      <Button
        variant="ghost"
        className="-ml-3 size-11 shrink-0 rounded-full"
        aria-label={t.common.back}
        onClick={goBack}
      >
        <ChevronLeftIcon className="size-6" />
      </Button>
      <div>
        <h1 className="text-2xl font-extrabold italic">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </header>
  );
}
