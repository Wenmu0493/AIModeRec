import { getStore } from '@/lib/data/mem';
import type { PeopleIntentOptions } from './types';

export function buildIntentOptions(): PeopleIntentOptions {
  const s = getStore();
  const companies = Array.from(new Set(s.employments.map(e => e.company))).filter(Boolean);
  const certificates = Array.from(new Set((s.personCertificates || []).map(c => c.name))).filter(Boolean);
  const honors = Array.from(new Set((s.personHonors || []).map(h => h.honor))).filter(
    (name): name is string => Boolean(name && name.trim()),
  );
  return { companies, certificates, honors };
}
