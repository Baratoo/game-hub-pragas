/** Um número em destaque, com o que ele significa. Use dentro de uma lista "dl". */
export function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1 border-t pt-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl leading-tight type-title">{value}</dd>
      {note && <dd className="text-sm text-muted-foreground">{note}</dd>}
    </div>
  );
}
