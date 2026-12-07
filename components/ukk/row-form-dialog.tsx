'use client'

import { useMemo, useState } from 'react'
import { Combobox, type ComboOption } from './combobox'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  BULAN_LIST,
  DATA_COLUMNS,
  VOLUME_COLUMNS,
  formatVolume,
  rowTotal,
  todayDDMMYYYY,
  type DataColumn,
  type PetakOption,
  type UkkRow,
} from '@/lib/ukk'

type FormValues = Record<DataColumn, string>

function emptyValues(): FormValues {
  const values = Object.fromEntries(DATA_COLUMNS.map((c) => [c, ''])) as FormValues
  values['TANGGAL KOREKSI'] = todayDDMMYYYY()
  values['PERIODE'] = '2027'
  return values
}

function toInputNumber(value: string) {
  return value.replace(',', '.')
}

type FormProps = {
  editing: UkkRow | null
  suggestions: { bkph: string[]; rph: string[]; jenis: string[] }
  petakList: PetakOption[]
  uraianList: string[]
  onSubmit: (values: FormValues) => Promise<boolean>
}

export function RowFormDialog({
  open,
  onOpenChange,
  ...props
}: FormProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        {open && <RowForm key={props.editing?._row ?? 'new'} {...props} />}
      </DialogContent>
    </Dialog>
  )
}

function RowForm({ editing, suggestions, petakList, uraianList, onSubmit }: FormProps) {
  const [values, setValues] = useState<FormValues>(() => {
    if (!editing) return emptyValues()
    const v = { ...emptyValues() }
    for (const col of DATA_COLUMNS) v[col] = editing[col] ?? ''
    for (const col of VOLUME_COLUMNS) v[col] = toInputNumber(v[col])
    v['VOLUME LAINYA'] = toInputNumber(v['VOLUME LAINYA'])
    return v
  })
  const [saving, setSaving] = useState(false)

  const petakOptions: ComboOption[] = useMemo(
    () =>
      petakList.map((p, i) => ({
        value: p.petak,
        label: p.petak,
        hint: [p.rph && `RPH ${p.rph}`, p.bkph && `BKPH ${p.bkph}`].filter(Boolean).join(' · '),
        key: `p-${i}`,
      })),
    [petakList],
  )
  const uraianOptions: ComboOption[] = useMemo(
    () => uraianList.map((u, i) => ({ value: u, label: u, key: `u-${i}` })),
    [uraianList],
  )

  function selectPetak(option: ComboOption) {
    const index = option.key?.startsWith('p-') ? Number(option.key.slice(2)) : -1
    const match = petakList[index]
    setValues((prev) =>
      match
        ? { ...prev, PETAK: match.petak, RPH: match.rph || prev.RPH, BKPH: match.bkph || prev.BKPH }
        : { ...prev, PETAK: option.value },
    )
  }

  const total = rowTotal(values)
  const set = (col: DataColumn) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((prev) => ({ ...prev, [col]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await onSubmit({ ...values, 'JUMLAH TOTAL (M3)': String(total) })
    setSaving(false)
  }

  const textField = (col: DataColumn, opts: { required?: boolean; list?: string; placeholder?: string } = {}) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`fld-${col}`}>
        {col}
        {opts.required && <span className="text-destructive" aria-hidden="true">*</span>}
      </Label>
      <Input
        id={`fld-${col}`}
        value={values[col]}
        onChange={set(col)}
        required={opts.required}
        list={opts.list}
        placeholder={opts.placeholder}
        maxLength={200}
      />
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{editing ? `Edit Data · Baris ${editing._row}` : 'Tambah Data UKK'}</DialogTitle>
        <DialogDescription>
          Jumlah total dihitung otomatis dari Volume AI + AII + AIII.
        </DialogDescription>
      </DialogHeader>

      <datalist id="dl-bkph">{suggestions.bkph.map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-rph">{suggestions.rph.map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-jenis">{suggestions.jenis.map((v) => <option key={v} value={v} />)}</datalist>

      <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <legend className="sr-only">Identitas</legend>
        {textField('NO SPJ', { required: true, placeholder: 'Nomor SPJ' })}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fld-TANGGAL KOREKSI">TANGGAL KOREKSI</Label>
          <Input
            id="fld-TANGGAL KOREKSI"
            value={values['TANGGAL KOREKSI']}
            onChange={set('TANGGAL KOREKSI')}
            pattern="\d{2}/\d{2}/\d{4}"
            title="Format DD/MM/YYYY"
            placeholder="DD/MM/YYYY"
            className="font-mono"
          />
        </div>
        {textField('BKPH', { required: true, list: 'dl-bkph' })}
        {textField('RPH', { required: true, list: 'dl-rph' })}
        {textField('PERIODE')}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fld-BULAN">
            BULAN<span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <select
            id="fld-BULAN"
            required
            value={values['BULAN']}
            onChange={set('BULAN')}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">Pilih bulan</option>
            {values['BULAN'] && !(BULAN_LIST as readonly string[]).includes(values['BULAN']) && (
              <option value={values['BULAN']}>{values['BULAN']}</option>
            )}
            {BULAN_LIST.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        {textField('JENIS KAYU', { required: true, list: 'dl-jenis' })}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fld-PETAK">
            PETAK<span className="text-destructive" aria-hidden="true">*</span>
          </Label>
          <Combobox
            id="fld-PETAK"
            value={values.PETAK}
            options={petakOptions}
            onSelect={selectPetak}
            allowCustom={petakOptions.length === 0}
            required
            maxLength={200}
            placeholder={petakOptions.length ? 'Pilih petak' : 'Ketik petak'}
            emptyText="Petak tidak ditemukan."
          />
          <p className="text-xs text-muted-foreground">RPH &amp; BKPH terisi otomatis sesuai petak.</p>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border bg-muted/50 p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Volume (m³)</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {VOLUME_COLUMNS.map((col) => (
            <div key={col} className="flex flex-col gap-1.5">
              <Label htmlFor={`fld-${col}`}>{col.replace(' (M3)', '')}</Label>
              <Input
                id={`fld-${col}`}
                type="number"
                inputMode="decimal"
                step="0.001"
                min="0"
                value={values[col]}
                onChange={set(col)}
                placeholder="0"
                className="bg-card text-right font-mono"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-md bg-primary px-4 py-3 text-primary-foreground">
          <span className="text-sm font-medium">JUMLAH TOTAL (M3)</span>
          <output aria-live="polite" className="font-mono text-xl font-semibold tabular-nums">
            {formatVolume(total)}
          </output>
        </div>
      </fieldset>

      <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <legend className="sr-only">Lainnya</legend>
        {textField('NAMA DETASIR')}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fld-VOLUME LAINYA">VOLUME LAINYA</Label>
          <Input
            id="fld-VOLUME LAINYA"
            type="number"
            inputMode="decimal"
            step="0.001"
            min="0"
            value={values['VOLUME LAINYA']}
            onChange={set('VOLUME LAINYA')}
            className="text-right font-mono"
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="fld-URAIAN">URAIAN YANG DI BONKAN</Label>
          <Combobox
            id="fld-URAIAN"
            value={values['URAIAN YANG DI BONKAN']}
            options={uraianOptions}
            onSelect={(o) => setValues((prev) => ({ ...prev, 'URAIAN YANG DI BONKAN': o.value }))}
            allowCustom
            placeholder="Pilih uraian atau ketik manual"
            emptyText="Tidak ada di daftar — ketik untuk isi manual."
          />
        </div>
      </fieldset>

      <DialogFooter showCloseButton>
        <Button type="submit" disabled={saving}>
          {saving ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Tambah Data'}
        </Button>
      </DialogFooter>
    </form>
  )
}
