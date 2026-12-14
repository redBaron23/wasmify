/** Accessible accordion of questions (native <details>, no JS). */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y rounded-2xl border bg-card shadow-xs">
      {items.map(({ q, a }) => (
        <details key={q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium outline-hidden focus-visible:text-primary sm:text-base">
            <h3 className="font-medium">{q}</h3>
            <span
              aria-hidden
              className="relative h-4 w-4 shrink-0 text-muted-foreground before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:bg-current after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0"
            />
          </summary>
          <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}
