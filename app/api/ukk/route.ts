import { NextResponse } from 'next/server'
import { DATA_COLUMNS, normalizeRows, type UkkAction } from '@/lib/ukk'
import { isPinAccepted } from '@/lib/pin'

const APPS_SCRIPT_URL =
  process.env.APPS_SCRIPT_URL ??
  'https://script.google.com/macros/s/AKfycbzq_ymZN4rhgk8YzZYIwSUeNBRuv7LdSBxcCBOqLBl4evKqpPbifBrqYF9gY65bLm17/exec'

const ACCESS_HINT =
  "Apps Script tidak mengembalikan JSON. Pastikan Web App di-deploy dengan akses 'Siapa saja' (Anyone) dan URL /exec sudah benar."

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(ACCESS_HINT)
  }
}

export async function GET() {
  try {
    const res = await fetch(APPS_SCRIPT_URL, { cache: 'no-store', redirect: 'follow' })
    const json = await readJson(res)
    return NextResponse.json({ rows: normalizeRows(json) })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal mengambil data.' },
      { status: 502 },
    )
  }
}

const ACTIONS: readonly UkkAction[] = ['add', 'edit', 'delete']
const MAX_FIELD_LENGTH = 2000

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 })
  }

  const action = body.action as UkkAction
  if (!ACTIONS.includes(action)) {
    return NextResponse.json({ error: 'Aksi tidak dikenal.' }, { status: 400 })
  }

  const pin = typeof body.pin === 'string' ? body.pin.trim() : ''
  if (!pin || !isPinAccepted(pin)) {
    return NextResponse.json({ error: 'PIN admin salah.' }, { status: 401 })
  }

  const row = Number(body._row)
  if (action !== 'add' && (!Number.isInteger(row) || row < 2)) {
    return NextResponse.json({ error: 'Nomor baris (_row) tidak valid.' }, { status: 400 })
  }

  const payload: Record<string, unknown> = {
    action,
    pin,
    _row: action === 'add' ? '' : row,
  }
  for (const col of DATA_COLUMNS) {
    const value = body[col]
    const text = value === null || value === undefined ? '' : String(value)
    if (text.length > MAX_FIELD_LENGTH) {
      return NextResponse.json({ error: `Isian ${col} terlalu panjang.` }, { status: 400 })
    }
    payload[col] = text
  }

  try {
    // text/plain avoids Apps Script's lack of CORS/preflight support; the script reads e.postData.contents.
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      cache: 'no-store',
    })
    const json = (await readJson(res)) as Record<string, unknown>
    const failed =
      json?.success === false ||
      json?.ok === false ||
      String(json?.status ?? '').toLowerCase() === 'error'
    if (failed) {
      const message = String(json.message ?? json.error ?? 'Apps Script menolak permintaan.')
      return NextResponse.json({ error: message }, { status: 400 })
    }
    return NextResponse.json({ ok: true, result: json })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal mengirim data.' },
      { status: 502 },
    )
  }
}
