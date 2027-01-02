import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** Aviso discreto no canto da tela. */
export function Notice({
  title,
  children,
  action,
  onClose,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="relative flex flex-col items-start gap-2.5 rounded-lg border bg-card p-3 pr-11 text-sm shadow-lg transition-[opacity,translate] duration-250 ease-out starting:translate-y-3 starting:opacity-0">
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{title}</p>
        <p className="text-muted-foreground">{children}</p>
      </div>
      {action}
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Fechar aviso: ${title}`}
        className="absolute top-1 right-1"
        onClick={onClose}
      >
        <XIcon aria-hidden />
      </Button>
    </div>
  );
}
