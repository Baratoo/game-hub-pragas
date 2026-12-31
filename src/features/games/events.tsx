import type { ReactNode } from "react";

import { formatDate } from "@/features/history/format";

import type { LocalEvent } from "./types";

export function EventText({ event, children }: { event: LocalEvent; children?: ReactNode }) {
  return (
    <div className="min-w-0 text-sm">
      <p className="line-clamp-2 wrap-anywhere">
        {event.kind === "installed" ? "Instalou" : "Desinstalou"} {children}
      </p>
      <p className="text-muted-foreground">{formatDate(event.at)}</p>
    </div>
  );
}

export const eventKey = (event: LocalEvent) => `${event.at}-${event.appId}-${event.kind}`;
