import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const enr = searchParams.get('enr'); // Extract 'enr'

  if (!enr) {
    return NextResponse.json({ error: 'Missing enr parameter' }, { status: 400 });
  }

  return NextResponse.json({ results: `${enr}` });
}
