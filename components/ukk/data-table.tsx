'use client'

import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DATA_COLUMNS, NUMERIC_COLUMNS, formatVolume, parseNumber, type UkkRow } from '@/lib/ukk'
import { cn } from '@/lib/utils'

const WIDE_COLUMNS = new Set(['URAIAN YANG DI BONKAN', 'NAMA DETASIR'])

export function DataTable({
  rows,
  isAdmin,
  isLoading,
  onEdit,
  onDelete,
}: {
  rows: UkkRow[]
  isAdmin: boolean
  isLoading: boolean
  onEdit: (row: UkkRow) => void
  onDelete: (row: UkkRow) => void
}) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Tabel Register UKK Kayu 2027</caption>
          <thead className="sticky top-0 z-20 bg-secondary text-secondary-foreground">
            <tr>
              <th scope="col" className="sticky left-0 z-30 border-b bg-secondary px-3 py-2.5 text-left font-mono text-xs font-semibold">
                #
              </th>
              {DATA_COLUMNS.map((col) => (
                <th
                  key={col}
                  scope="col"
                  className={cn(
                    'border-b px-3 py-2.5 text-xs font-semibold whitespace-nowrap uppercase',
                    NUMERIC_COLUMNS.includes(col) ? 'text-right' : 'text-left',
                  )}
                >
                  {col}
                </th>
              ))}
              {isAdmin && (
                <th scope="col" className="sticky right-0 z-30 border-b bg-secondary px-3 py-2.5 text-right text-xs font-semibold uppercase">
                  Aksi
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`sk-${i}`} className="border-b">
                  <td colSpan={DATA_COLUMNS.length + 2} className="px-3 py-3">
                    <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  </td>
                </tr>
              ))}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={DATA_COLUMNS.length + 2} className="px-4 py-12 text-center text-muted-foreground">
                  Tidak ada data yang cocok dengan filter.
                </td>
              </tr>
            )}
            {!isLoading &&
              rows.map((row, index) => (
                <tr key={row._row} className="group border-b last:border-b-0 odd:bg-card even:bg-muted/40 hover:bg-secondary/70">
                  <td className="sticky left-0 z-10 bg-inherit px-3 py-2 font-mono text-xs text-muted-foreground">
                    {index + 1}
                  </td>
                  {DATA_COLUMNS.map((col) => {
                    const numeric = NUMERIC_COLUMNS.includes(col)
                    const isTotal = col === 'JUMLAH TOTAL (M3)'
                    return (
                      <td
                        key={col}
                        className={cn(
                          'px-3 py-2 align-top',
                          numeric ? 'text-right font-mono tabular-nums whitespace-nowrap' : 'whitespace-nowrap',
                          WIDE_COLUMNS.has(col) && 'min-w-56 whitespace-normal',
                          col === 'NO SPJ' && 'font-medium',
                          isTotal && 'font-semibold text-primary',
                        )}
                      >
                        {numeric && row[col] !== '' ? formatVolume(parseNumber(row[col])) : row[col] || '—'}
                      </td>
                    )
                  })}
                  {isAdmin && (
                    <td className="sticky right-0 z-10 bg-inherit px-2 py-1.5">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Edit baris ${row['NO SPJ'] || row._row}`}
                          onClick={() => onEdit(row)}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          aria-label={`Hapus baris ${row['NO SPJ'] || row._row}`}
                          onClick={() => onDelete(row)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
