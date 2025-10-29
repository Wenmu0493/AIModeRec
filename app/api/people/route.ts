import { NextResponse } from 'next/server';
import { bootstrapOnce } from '@/lib/bootstrap';
import { getStore } from '@/lib/data/mem';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  await bootstrapOnce();
  const s = getStore();
  return NextResponse.json({ total: s.persons.length, persons: s.persons });
}