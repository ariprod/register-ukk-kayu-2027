import { NextResponse } from 'next/server'
import { hasServerPin, isPinAccepted } from '@/lib/pin'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const pin = typeof body?.pin === 'string' ? body.pin.trim() : ''
  if (!/^\d{4,8}$/.test(pin)) {
    return NextResponse.json({ error: 'PIN harus 4–8 digit angka.' }, { status: 400 })
  }
  if (!isPinAccepted(pin)) {
    return NextResponse.json({ error: 'PIN salah.' }, { status: 401 })
  }
  return NextResponse.json({ ok: true, serverVerified: hasServerPin() })
}
