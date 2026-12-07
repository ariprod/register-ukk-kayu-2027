import { formatVolume } from '@/lib/ukk'

export type Totals = { ai: number; aii: number; aiii: number; total: number; count: number }

export function Summary({ totals, filtered }: { totals: Totals; filtered: boolean }) {
  const items = [
    { label: 'Volume AI', value: totals.ai },
    { label: 'Volume AII', value: totals.aii },
    { label: 'Volume AIII', value: totals.aiii },
  ]

  return (
    <section aria-label="Rekap volume" className="overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 border-b bg-muted/60 px-4 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Rekap volume {filtered ? '· sesuai filter' : '· semua data'}
        </h2>
        <span className="font-mono text-xs text-muted-foreground">{totals.count} baris</span>
      </div>
      <dl className="grid grid-cols-2 md:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-1 border-r border-b px-4 py-4 md:border-b-0">
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd className="font-mono text-xl font-medium tabular-nums md:text-2xl">
              {formatVolume(item.value)}
              <span className="ml-1 text-xs text-muted-foreground">m³</span>
            </dd>
          </div>
        ))}
        <div className="flex flex-col gap-1 bg-primary px-4 py-4 text-primary-foreground">
          <dt className="text-sm text-primary-foreground/80">Jumlah Total</dt>
          <dd className="font-mono text-xl font-semibold tabular-nums md:text-2xl">
            {formatVolume(totals.total)}
            <span className="ml-1 text-xs text-primary-foreground/80">m³</span>
          </dd>
        </div>
      </dl>
    </section>
  )
}
