'use client'

import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export type FilterState = {
  bkph: string
  rph: string
  bulan: string
  jenis: string
  query: string
}

export const EMPTY_FILTERS: FilterState = { bkph: '', rph: '', bulan: '', jenis: '', query: '' }

type Options = { bkph: string[]; rph: string[]; bulan: string[]; jenis: string[] }

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <option value="">Semua</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  )
}

export function Filters({
  filters,
  options,
  onChange,
}: {
  filters: FilterState
  options: Options
  onChange: (next: FilterState) => void
}) {
  const active = Object.values(filters).some(Boolean)
  const set = (patch: Partial<FilterState>) => onChange({ ...filters, ...patch })

  return (
    <section
      aria-label="Filter data"
      className="grid grid-cols-2 gap-3 rounded-lg border bg-card p-4 md:grid-cols-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.5fr)_auto] lg:items-end"
    >
      <FilterSelect
        id="f-bkph"
        label="BKPH"
        value={filters.bkph}
        options={options.bkph}
        onChange={(bkph) => set({ bkph, rph: '' })}
      />
      <FilterSelect id="f-rph" label="RPH" value={filters.rph} options={options.rph} onChange={(rph) => set({ rph })} />
      <FilterSelect
        id="f-bulan"
        label="Bulan"
        value={filters.bulan}
        options={options.bulan}
        onChange={(bulan) => set({ bulan })}
      />
      <FilterSelect
        id="f-jenis"
        label="Jenis Kayu"
        value={filters.jenis}
        options={options.jenis}
        onChange={(jenis) => set({ jenis })}
      />
      <div className="col-span-2 flex min-w-0 flex-col gap-1.5 md:col-span-2 lg:col-span-1">
        <label htmlFor="f-query" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Cari NO SPJ / Petak
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="f-query"
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="mis. SPJ-012 atau 45A"
            className="h-9 bg-card pl-8"
          />
        </div>
      </div>
      <Button
        variant="ghost"
        className="col-span-2 h-9 md:col-span-1"
        disabled={!active}
        onClick={() => onChange(EMPTY_FILTERS)}
      >
        <X data-icon="inline-start" aria-hidden="true" />
        Reset
      </Button>
    </section>
  )
}
