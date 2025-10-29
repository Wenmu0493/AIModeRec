import { NextResponse } from 'next/server';
import { bootstrapOnce } from '@/lib/bootstrap';
import { search } from '@/lib/data/mem';
import { buildIntentOptions } from '@/lib/search/ai/options';
import { extractPeopleIntent, ruleExtract as peopleRuleExtract } from '@/lib/search/ai/categories/people';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  await bootstrapOnce();
  const q = new URL(req.url).searchParams.get('q') ?? '';
  const options = buildIntentOptions();
  const filters = await extractPeopleIntent(q, options).catch(() => peopleRuleExtract(q, options));

  const certificates = Array.isArray(filters.certificates)
    ? filters.certificates.filter(Boolean)
    : [];

  const result = search({
    company: filters.company ?? undefined,
    certificate: certificates.length > 1 ? certificates : certificates[0],
    honor: filters.honor ?? undefined,
    sort: filters.sort ?? undefined,
    page: 1,
    pageSize: 30,
  });
  return NextResponse.json({ query:q, options, filters, ...result });
}
