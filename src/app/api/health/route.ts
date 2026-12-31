import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      app: 'studyroom',
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  )
}
