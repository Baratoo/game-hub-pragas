import { cn } from "@/lib/utils";

/** Trilho de progresso. O número escrito ao lado é que informa; a barra só acompanha. */
export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div aria-hidden className={cn("h-1.5 overflow-hidden rounded-full bg-secondary", className)}>
      <div className="h-full rounded-full bg-chart-1" style={{ width: `${value * 100}%` }} />
    </div>
  );
}
