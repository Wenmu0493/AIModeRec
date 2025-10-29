export type Person = {
  id: number;
  name: string;
  phone?: string;
  searchText?: string;
  embedding?: number[];
  createdAt: number;
  updatedAt: number;
};

export type Employment = {
  personId: number;
  company: string;
  start: string;
  end?: string;
  note?: string | null;
};

export type PersonCertificate = {
  personId: number;
  name: string;
  level?: string | null;
  issuer?: string | null;
  issuedAt?: string | null;
};

export type PersonHonor = {
  personId: number;
  honor: string;
  title?: string | null;
  issuer?: string | null;
  issuedAt?: string | null;
};

export type PersonHonorSummary = Omit<PersonHonor, 'personId'>;

export type PersonMetrics = {
  personId: number;
  certificates: PersonCertificate[];
  honors: PersonHonorSummary[];
  companies: string[];
};

type Store = {
  seq: number;
  persons: Person[];
  employments: Employment[];
  personCertificates: PersonCertificate[];
  personHonors: PersonHonor[];
  metrics: Map<number, PersonMetrics>;
};

declare global {
  // eslint-disable-next-line no-var
  var __MEM_STORE__: Store | undefined;
}

const store: Store =
  globalThis.__MEM_STORE__ ??
  (globalThis.__MEM_STORE__ = {
    seq: 0,
    persons: [],
    employments: [],
    personCertificates: [],
    personHonors: [],
    metrics: new Map<number, PersonMetrics>(),
  });

export function getStore() {
  return store;
}

export function reset() {
  store.seq = 0;
  store.persons = [];
  store.employments = [];
  store.personCertificates = [];
  store.personHonors = [];
  store.metrics = new Map<number, PersonMetrics>();
}

type PersonInput = Omit<Person, 'id' | 'createdAt' | 'updatedAt'> & { id?: number };

export function upsertPerson(p: PersonInput): Person {
  if (p.id) {
    const idx = store.persons.findIndex((x) => x.id === p.id);
    if (idx >= 0) {
      store.persons[idx] = { ...store.persons[idx], ...p, updatedAt: Date.now() };
      return store.persons[idx];
    }
  }
  const row: Person = { id: ++store.seq, createdAt: Date.now(), updatedAt: Date.now(), ...p };
  store.persons.push(row);
  return row;
}

export function addEmployment(e: Employment) {
  if (!e.personId || !e.company || !e.start) {
    return;
  }
  store.employments.push(e);
}

export function addCertificate(cert: PersonCertificate) {
  if (!cert.personId || !cert.name) {
    return;
  }
  store.personCertificates.push({
    personId: cert.personId,
    name: cert.name,
    level: cert.level ?? null,
    issuer: cert.issuer ?? null,
    issuedAt: cert.issuedAt ?? null,
  });
}
export function addHonor(input: PersonHonor) {
  if (!input.personId || !input.honor) {
    return;
  }

  store.personHonors.push({
    personId: input.personId,
    honor: input.honor,
    title: input.title ?? null,
    issuer: input.issuer ?? null,
    issuedAt: input.issuedAt ?? null,
  });
}

function norm(s?: string | null) {
  return (s ?? '')
    .replace(/\s+/g, '')
    .replace(/[A-Z a-z 0-9]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .toLowerCase()
    .trim();
}

export function rebuildMetrics() {
  const prev = new Map(store.metrics);
  store.metrics.clear();

  const companiesByPerson = new Map<number, string[]>();
  for (const emp of store.employments) {
    const arr = companiesByPerson.get(emp.personId) ?? [];
    arr.push(emp.company);
    companiesByPerson.set(emp.personId, arr);
  }

  const certsByPerson = new Map<number, PersonCertificate[]>();
  for (const cert of store.personCertificates) {
    const list = certsByPerson.get(cert.personId) ?? [];
    list.push(cert);
    certsByPerson.set(cert.personId, list);
  }

  const honorsByPerson = new Map<number, PersonHonor[]>();
  for (const honor of store.personHonors) {
    const list = honorsByPerson.get(honor.personId) ?? [];
    list.push(honor);
    honorsByPerson.set(honor.personId, list);
  }

  for (const p of store.persons) {
    const seeded = prev.get(p.id);
    const certs = certsByPerson.get(p.id) ?? [];
    const honors = honorsByPerson.get(p.id) ?? [];
    const companyEntries = companiesByPerson.get(p.id) ?? [];

    const deduped: PersonCertificate[] = [];
    const seen = new Set<string>();
    for (const c of certs) {
      const key = `${norm(c.name)}|${norm(c.level)}|${norm(c.issuer)}|${norm(c.issuedAt)}`;
      if (seen.has(key)) continue;
      deduped.push(c);
      seen.add(key);
    }

    const dedupedHonors: PersonHonorSummary[] = [];
    const honorSeen = new Set<string>();
    for (const h of honors) {
      const key = `${norm(h.honor)}|${norm(h.title)}|${norm(h.issuer)}|${norm(h.issuedAt)}`;
      if (honorSeen.has(key)) continue;
      dedupedHonors.push({
        honor: h.honor,
        title: h.title ?? null,
        issuer: h.issuer ?? null,
        issuedAt: h.issuedAt ?? null,
      });
      honorSeen.add(key);
    }

    const companySet = Array.from(
      new Set(companyEntries.filter(Boolean).map((c) => String(c)))
    );

    const metrics: PersonMetrics = seeded
      ? { ...seeded, personId: p.id }
      : { personId: p.id, certificates: [], honors: [], companies: [] };
    metrics.certificates = deduped;
    metrics.honors = dedupedHonors;
    metrics.companies = companySet;
    store.metrics.set(p.id, metrics);
  }
}

export type SearchInput = {
  company?: string;
  certificate?: string | string[];
  honor?: string;
  sort?: 'updated_desc' | 'name_asc' | 'name_desc';
  page?: number;
  pageSize?: number;
};

function identityKey(p: { name?: string; phone?: string; idNoHash?: string }) {
  if (p.idNoHash) return `id:${p.idNoHash}`;
  const phoneDigits = (p.phone ?? '').replace(/\D/g, '');
  return `${norm(p.name)}|${phoneDigits}`;
}

export function search(input: SearchInput) {
  const { certificate, company, honor, sort } = input;

  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.max(1, input.pageSize ?? 10);
  const companyKey = company ? norm(company) : '';
  const honorKey = honor ? norm(honor) : '';
  const certList = Array.isArray(certificate)
    ? certificate.filter(Boolean).map(norm)
    : certificate
    ? [norm(certificate)]
    : [];

  const items = store.persons
    .filter((p) => {
      const m = store.metrics.get(p.id);
      if (!m) return false;

      if (companyKey) {
        const hasCompany = (m.companies || []).some((c) => norm(c) === companyKey);
        if (!hasCompany) return false;
      }

      if (certList.length > 0) {
        const personCerts = (m.certificates || []).map((c) => norm(c.name));
        const allMatch = certList.every((req) => personCerts.includes(req));
        if (!allMatch) return false;
      }

      if (honorKey) {
        const personHonors = (m.honors || []).flatMap((h) => {
          const values = [h.honor];
          if (h.title) values.push(h.title);
          return values.filter(Boolean).map(norm);
        });
        const hashonor = personHonors.includes(honorKey);
        if (!hashonor) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'name_asc') return String(a.name).localeCompare(String(b.name));
      if (sort === 'name_desc') return String(b.name).localeCompare(String(a.name));
      return (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
    });

  const seen = new Set<string>();
  const deduped: Person[] = [];
  for (const p of items) {
    const key = identityKey(p);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(p);
  }

  const total = deduped.length;
  const start = (page - 1) * pageSize;
  const pageItems = deduped.slice(start, start + pageSize);

  const enriched = pageItems.map((p) => {
    const m = store.metrics.get(p.id)!;
    return {
      id: p.id,
      name: p.name,
      phone: p.phone,
      updatedAt: p.updatedAt,
      companies: m.companies ?? [],
      certificates: (m.certificates || []).map((c) => ({
        name: c.name,
        level: c.level ?? null,
        issuer: c.issuer ?? null,
        issuedAt: c.issuedAt ?? null,
      })),
      honors: (m.honors || []).map((h) => ({
        honor: h.honor,
        title: h.title ?? null,
        issuer: h.issuer ?? null,
        issuedAt: h.issuedAt ?? null,
      })),
    };
  });

  return { items: enriched, total, page, pageSize };
}
