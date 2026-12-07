'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { toast } from 'sonner'
import { Download, LockKeyhole, LogOut, Plus, RefreshCw, TreePine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { BULAN_LIST, DATA_COLUMNS, buildCsv, parseNumber, type DataColumn, type UkkAction, type UkkPayload, type UkkRow } from '@/lib/ukk'
import { EMPTY_FILTERS, Filters, type FilterState } from './filters'
import { Summary, type Totals } from './summary'
import { DataTable } from './data-table'
import { PinDialog } from './pin-dialog'
import { RowFormDialog } from './row-form-dialog'

async function fetcher(url: string): Promise<UkkPayload> {
  const res = await fetch(url)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'Gagal memuat data.')
  return { rows: json.rows ?? [], petakList: json.petakList ?? [], uraianList: json.uraianList ?? [] }
}

function uniqueSorted(values: string[]) {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'id', { numeric: true }),
  )
}

export function RegisterApp() {
  const { data, error, isLoading, isValidating, mutate } = useSWR('/api/ukk', fetcher, {
    revalidateOnFocus: false,
  })
  const rows = useMemo(() => data?.rows ?? [], [data])
  const petakList = useMemo(() => data?.petakList ?? [], [data])
  const uraianList = useMemo(() => data?.uraianList ?? [], [data])

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [adminPin, setAdminPin] = useState<string | null>('123456')
  const [pinOpen, setPinOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<UkkRow | null>(null)
  const [deleting, setDeleting] = useState<UkkRow | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const options = useMemo(() => {
    const bulanInData = uniqueSorted(rows.map((r) => r.BULAN))
    const order = (b: string) => {
      const i = (BULAN_LIST as readonly string[]).indexOf(b.toUpperCase())
      return i === -1 ? 99 : i
    }
    return {
      bkph: uniqueSorted(rows.map((r) => r.BKPH)),
      rph: uniqueSorted(rows.filter((r) => !filters.bkph || r.BKPH.trim() === filters.bkph).map((r) => r.RPH)),
      bulan: bulanInData.sort((a, b) => order(a) - order(b)),
      jenis: uniqueSorted(rows.map((r) => r['JENIS KAYU'])),
    }
  }, [rows, filters.bkph])

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (!filters.bkph || r.BKPH.trim() === filters.bkph) &&
        (!filters.rph || r.RPH.trim() === filters.rph) &&
        (!filters.bulan || r.BULAN.trim() === filters.bulan) &&
        (!filters.jenis || r['JENIS KAYU'].trim() === filters.jenis) &&
        (!q || r['NO SPJ'].toLowerCase().includes(q) || r.PETAK.toLowerCase().includes(q)),
    )
  }, [rows, filters])

  const totals: Totals = useMemo(
    () =>
      filtered.reduce(
        (acc, r) => ({
          ai: acc.ai + parseNumber(r['VOLUME AI (M3)']),
          aii: acc.aii + parseNumber(r['VOLUME AII (M3)']),
          aiii: acc.aiii + parseNumber(r['VOLUME AIII (M3)']),
          total: acc.total + parseNumber(r['JUMLAH TOTAL (M3)']),
          count: acc.count + 1,
        }),
        { ai: 0, aii: 0, aiii: 0, total: 0, count: 0 },
      ),
    [filtered],
  )

  async function send(action: UkkAction, values: Partial<Record<DataColumn, string>>, row?: number) {
    if (!adminPin) {
      setPinOpen(true)
      return false
    }
    const payload: Record<string, unknown> = { action, pin: adminPin, _row: row ?? '' }
    for (const col of DATA_COLUMNS) payload[col] = values[col] ?? ''
    const res = await fetch('/api/ukk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(json.error ?? 'Gagal menyimpan data.')
      if (res.status === 401) setAdminPin(null)
      return false
    }
    await mutate()
    return true
  }

  async function handleFormSubmit(values: Record<DataColumn, string>) {
    const ok = await send(editing ? 'edit' : 'add', values, editing?._row)
    if (ok) {
      toast.success(editing ? 'Data berhasil diperbarui.' : 'Data baru berhasil ditambahkan.')
      setFormOpen(false)
      setEditing(null)
    }
    return ok
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeletingBusy(true)
    const ok = await send('delete', deleting, deleting._row)
    setDeletingBusy(false)
    if (ok) {
      toast.success(`Baris ${deleting['NO SPJ'] || deleting._row} dihapus.`)
      setDeleting(null)
    }
  }

  function exportCsv() {
    const csv = buildCsv(filtered)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `register-ukk-kayu-2027_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const isAdmin = adminPin !== null
  const hasFilter = Object.values(filters).some(Boolean)

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-4 py-6 md:px-8 md:py-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <TreePine className="size-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Uji Kualitas Kayu</p>
            <h1 className="text-2xl font-semibold text-balance md:text-3xl">Register UKK Kayu 2027</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => mutate()} disabled={isValidating} aria-label="Muat ulang data">
            <RefreshCw data-icon="inline-start" className={isValidating ? 'animate-spin' : ''} aria-hidden="true" />
            <span className="hidden sm:inline">Muat ulang</span>
          </Button>
          <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download data-icon="inline-start" aria-hidden="true" />
            Export Excel (.csv)
          </Button>
          {isAdmin ? (
            <>
              <Button
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus data-icon="inline-start" aria-hidden="true" />
                Tambah Data
              </Button>
                         <Button variant="secondary" onClick={() => setAdminPin(null)}>
             <LogOut data-icon="inline-start" aria-hidden="true" />
             Keluar Admin
           </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setPinOpen(true)}>
              <LockKeyhole data-icon="inline-start" aria-hidden="true" />
              Mode Admin
            </Button>
          )}
        </div>
      </header>

      {isAdmin && (
        <p role="status" className="rounded-md border border-accent/60 bg-accent/15 px-4 py-2 text-sm">
          <span className="font-semibold">Mode Admin aktif.</span> Anda dapat menambah, mengedit, dan menghapus baris.
        </p>
      )}

      <Summary totals={totals} filtered={hasFilter} />
      <Filters filters={filters} options={options} onChange={setFilters} />

      {error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-5">
          <p className="font-semibold text-destructive">Gagal memuat data dari Apps Script</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{error.message}</p>
          <div>
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              Coba lagi
            </Button>
          </div>
        </div>
      ) : (
        <DataTable
          rows={filtered}
          isAdmin={isAdmin}
          isLoading={isLoading}
          onEdit={(row) => {
            setEditing(row)
            setFormOpen(true)
          }}
          onDelete={setDeleting}
        />
      )}

      <PinDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        onSuccess={(pin) => {
          setAdminPin(pin)
          setPinOpen(false)
          toast.success('Mode Admin aktif.')
        }}
      />

      <RowFormDialog
        open={formOpen}
        editing={editing}
        suggestions={{ bkph: options.bkph, rph: uniqueSorted(rows.map((r) => r.RPH)), jenis: options.jenis }}
        petakList={petakList}
        uraianList={uraianList}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        onSubmit={handleFormSubmit}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus baris ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Data NO SPJ <strong>{deleting?.['NO SPJ'] || '—'}</strong> (Petak {deleting?.PETAK || '—'}, baris{' '}
              {deleting?._row}) akan dihapus permanen dari spreadsheet.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingBusy}>Batal</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete} disabled={deletingBusy}>
              {deletingBusy ? 'Menghapus…' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
