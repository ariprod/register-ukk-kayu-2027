export const DATA_COLUMNS = [
  'NO SPJ',
  'BKPH',
  'RPH',
  'TANGGAL KOREKSI',
  'PERIODE',
  'BULAN',
  'JENIS KAYU',
  'PETAK',
  'VOLUME AI (M3)',
  'VOLUME AII (M3)',
  'VOLUME AIII (M3)',
  'JUMLAH TOTAL (M3)',
  'NAMA DETASIR',
  'VOLUME LAINYA',
  'URAIAN YANG DI BONKAN',
] as const

export type DataColumn = (typeof DATA_COLUMNS)[number]

export type UkkRow = { _row: number } & Record<DataColumn, string>

export type UkkAction = 'add' | 'edit' | 'delete'

export const VOLUME_COLUMNS = [
  'VOLUME AI (M3)',
  'VOLUME AII (M3)',
  'VOLUME AIII (M3)',
] as const satisfies readonly DataColumn[]

export const NUMERIC_COLUMNS: readonly DataColumn[] = [
  ...VOLUME_COLUMNS,
  'JUMLAH TOTAL (M3)',
  'VOLUME LAINYA',
]

export const BULAN_LIST = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
] as const

export function parseNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (value === null || value === undefined) return 0
  let text = String(value).trim().replace(/\s/g, '')
  if (!text) return 0
  if (text.includes(',') && text.includes('.')) {
    text = text.replace(/\./g, '').replace(',', '.')
  } else if (text.includes(',')) {
    text = text.replace(',', '.')
  }
  const num = Number(text)
  return Number.isFinite(num) ? num : 0
}

export function roundVolume(value: number): number {
  return Math.round(value * 1000) / 1000
}

const numberFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
})

export function formatVolume(value: number): string {
  return numberFormatter.format(roundVolume(value))
}

export function todayDDMMYYYY(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date())
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('day')}/${get('month')}/${get('year')}`
}

/** Sheets often returns dates as ISO strings; show them as DD/MM/YYYY (WIB). */
export function formatTanggal(value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  const text = String(value).trim()
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) return text
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    const date = new Date(text)
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(date)
    }
  }
  return text
}

export function normalizeRows(payload: unknown): UkkRow[] {
  let list: unknown = payload
  if (list && typeof list === 'object' && !Array.isArray(list)) {
    const obj = list as Record<string, unknown>
    list = obj.data ?? obj.rows ?? obj.records ?? obj.result ?? []
  }
  if (!Array.isArray(list)) return []

  return list
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item, index) => {
      const row = { _row: Number(item._row) || index + 2 } as UkkRow
      for (const col of DATA_COLUMNS) {
        const raw = item[col]
        row[col] =
          col === 'TANGGAL KOREKSI'
            ? formatTanggal(raw)
            : raw === null || raw === undefined
              ? ''
              : String(raw)
      }
      return row
    })
    .filter((row) => DATA_COLUMNS.some((col) => row[col].trim() !== ''))
}

export type PetakOption = { petak: string; rph: string; bkph: string }

export type UkkPayload = {
  rows: UkkRow[]
  petakList: PetakOption[]
  uraianList: string[]
}

function pickKey(obj: Record<string, unknown>, ...names: string[]): string {
  for (const key of Object.keys(obj)) {
    if (names.includes(key.trim().toLowerCase())) {
      const value = obj[key]
      return value === null || value === undefined ? '' : String(value).trim()
    }
  }
  return ''
}

export function normalizePetakList(payload: unknown): PetakOption[] {
  if (!Array.isArray(payload)) return []
  const seen = new Set<string>()
  const result: PetakOption[] = []
  for (const item of payload) {
    const option =
      item && typeof item === 'object'
        ? {
            petak: pickKey(item as Record<string, unknown>, 'petak', 'nama petak', 'no petak'),
            rph: pickKey(item as Record<string, unknown>, 'rph'),
            bkph: pickKey(item as Record<string, unknown>, 'bkph'),
          }
        : { petak: item === null || item === undefined ? '' : String(item).trim(), rph: '', bkph: '' }
    const key = `${option.petak}|${option.rph}|${option.bkph}`
    if (!option.petak || seen.has(key)) continue
    seen.add(key)
    result.push(option)
  }
  return result.sort((a, b) => a.petak.localeCompare(b.petak, 'id', { numeric: true }))
}

export function normalizeUraianList(payload: unknown): string[] {
  if (!Array.isArray(payload)) return []
  const values = payload.map((item) =>
    item && typeof item === 'object'
      ? pickKey(item as Record<string, unknown>, 'uraian', 'uraian yang di bonkan', 'nama', 'value')
      : item === null || item === undefined
        ? ''
        : String(item).trim(),
  )
  return Array.from(new Set(values.filter(Boolean)))
}

export function normalizePayload(payload: unknown): UkkPayload {
  const obj =
    payload && typeof payload === 'object' && !Array.isArray(payload) ? (payload as Record<string, unknown>) : {}
  return {
    rows: normalizeRows(payload),
    petakList: normalizePetakList(obj.petakList),
    uraianList: normalizeUraianList(obj.uraianList),
  }
}

export function rowTotal(row: Pick<UkkRow, (typeof VOLUME_COLUMNS)[number]>): number {
  return roundVolume(VOLUME_COLUMNS.reduce((sum, col) => sum + parseNumber(row[col]), 0))
}

function csvCell(value: string): string {
  if (/[";\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

/** Semicolon-separated with BOM so Excel (locale Indonesia) opens columns correctly. */
export function buildCsv(rows: UkkRow[]): string {
  const header = ['NO', ...DATA_COLUMNS].map(csvCell).join(';')
  const body = rows.map((row, i) =>
    [
      String(i + 1),
      ...DATA_COLUMNS.map((col) =>
        NUMERIC_COLUMNS.includes(col) && row[col] !== ''
          ? String(roundVolume(parseNumber(row[col]))).replace('.', ',')
          : row[col],
      ),
    ]
      .map(csvCell)
      .join(';'),
  )
  return '\uFEFF' + [header, ...body].join('\r\n')
}
