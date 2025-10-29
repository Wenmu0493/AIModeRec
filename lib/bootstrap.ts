import { readAllPeopleJSON } from '@/lib/node-utils';
import {
  upsertPerson, addEmployment, addCertificate,
  rebuildMetrics, reset
} from '@/lib/data/mem';

let booted = false;

export async function bootstrapOnce(opts: { resetStore?: boolean } = {}) {
  if (booted && !opts.resetStore) return { ok: true, booted: true };
  if (opts.resetStore) reset();

  const files = await readAllPeopleJSON();

  for (const payload of files) {
    if (payload?.version === 'mem-v1' || payload?.version === 'cert-v1') {
      const idMap = new Map<string, number>();
      for (const p of payload.persons ?? []) {
        if (!p?.name) continue;
        const person = upsertPerson({ name: p.name, phone: p.phone ?? undefined });
        idMap.set(p.slug || p.name, person.id);
        for (const e of p.employments ?? []) {
          if (!e?.company || !e?.start) continue;
          addEmployment({ personId: person.id, company: e.company, start: e.start, end: e.end || undefined });
        }
        for (const cert of p.certificates ?? []) {
          if (!cert?.name) continue;
          addCertificate({
            personId: person.id,
            name: cert.name,
            level: cert.level ?? null,
            issuer: cert.issuer ?? null,
            issuedAt: cert.issuedAt ?? cert.date ?? null,
          });
        }
      }
      for (const cert of payload.certificates ?? []) {
        const pid = idMap.get(cert.person);
        if (!pid || !cert?.name) continue;
        addCertificate({
          personId: pid,
          name: cert.name,
          level: cert.level ?? null,
          issuer: cert.issuer ?? null,
          issuedAt: cert.issuedAt ?? cert.date ?? null,
        });
      }
      continue;
    }

    if (payload?.version === 'v2') {
      const p = payload?.person;
      if (!p?.name) continue;
      const person = upsertPerson({ name: p.name, phone: payload?.contacts?.phone_masked ?? undefined });
      for (const e of payload?.employments ?? []) {
        const start = e.start || e.start_date;
        const end = e.ongoing ? undefined : (e.end || e.end_date || undefined);
        if (!e?.company || !start) continue;
        addEmployment({ personId: person.id, company: e.company, start, end });
      }
      for (const cert of payload?.certificates ?? []) {
        if (!cert?.name) continue;
        addCertificate({
          personId: person.id,
          name: cert.name,
          level: cert.level ?? null,
          issuer: cert.issuer ?? null,
          issuedAt: cert.issuedAt ?? cert.date ?? null,
        });
      }
      continue;
    }

    const p = payload?.person;
    if (!p?.name) continue;
    const person = upsertPerson({ name: p.name, phone: p.phone_masked ?? undefined });
    for (const e of payload?.employments ?? []) {
      if (!e?.company || !e?.start_date) continue;
      addEmployment({ personId: person.id, company: e.company, start: e.start_date, end: e.end_date || undefined });
    }
    for (const cert of payload?.certificates ?? []) {
      if (!cert?.name) continue;
      addCertificate({
        personId: person.id,
        name: cert.name,
        level: cert.level ?? null,
        issuer: cert.issuer ?? null,
        issuedAt: cert.issuedAt ?? cert.date ?? null,
      });
    }
  }

  rebuildMetrics();
  booted = true;
  return { ok: true, count: files.length };
}
