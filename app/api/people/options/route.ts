import { NextResponse } from 'next/server';
import { bootstrapOnce } from '@/lib/bootstrap';
import { getStore } from '@/lib/data/mem';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  await bootstrapOnce();
  const s = getStore();
  const companies = Array.from(new Set(s.employments.map(e => e.company))).filter(Boolean);
  const certificates = Array.from(new Set((s.personCertificates || []).map(c => c.name))).filter(Boolean);
  const honors = Array.from(new Set((s.personHonors || []).map(h => h.honor))).filter(
    (name): name is string => Boolean(name && name.trim()),
  );
  return NextResponse.json({ companies, certificates, honors });
}
