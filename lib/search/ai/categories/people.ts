import { runIntentExtractor } from '../templateAISearch';
import type { PeopleIntentOptions, PeopleQueryStruct } from '../types';

function detectSort(query: string): PeopleQueryStruct['sort'] {
  if (/(姓名|名称).*(升序|从小到大|A到Z)/i.test(query)) return 'name_asc';
  if (/(姓名|名称).*(降序|从大到小|Z到A)/i.test(query)) return 'name_desc';
  if (/最新|最近|更新时间/i.test(query)) return 'updated_desc';
  return null;
}

export function ruleExtract(query: string, options: PeopleIntentOptions): PeopleQueryStruct {
  const sort = detectSort(query) ?? 'updated_desc';
  const found = new Set<string>();
  let company: string | null = null;
  let honor: string | null = null;

  for (const name of options.companies ?? []) {
    if (!name) continue;
    if (query.includes(name)) {
      company = name;
      break;
    }
  }

  for (const name of options.honors ?? []) {
    if (!name) continue;
    if (query.includes(name)) {
      honor = name;
      break;
    }
  }

  for (const name of options.certificates ?? []) {
    if (!name) continue;
    if (query.includes(name)) found.add(name);
  }

  return {
    company,
    certificates: found.size > 0 ? Array.from(found) : null,
    honor,
    sort,
  };
}

type Fewshot = {
  query: string;
  answer: Partial<PeopleQueryStruct>;
};

const FEWSHOTS: Fewshot[] = [
  {
    query: '找鼎正工程咨询股份有限公司里有一级建造师证书、拿过国家科技进步奖的人，按姓名升序排序',
    answer: {
      company: '鼎正工程咨询股份有限公司',
      certificates: ['一级建造师'],
      honor: '国家科技进步奖',
      sort: 'name_asc',
    },
  },
  {
    query: '需要注册监理工程师和安全生产考核B证，默认排序即可',
    answer: { certificates: ['注册监理工程师', '安全生产考核B证'], sort: 'updated_desc' },
  },
];

function buildSystemPrompt(): string {
  return [
    '你是证书人员检索的意图解析器。',
    '只能在 OPTIONS.companies 中选择 company，在 OPTIONS.certificates 中选择证书名称，在 OPTIONS.honors 中选择 honor；不在列表里的填 null。',
    '把用户查询转换成 JSON：{company, certificates, honor, sort}。',
    'company: string|null；certificates: string[]|null；honor: string|null；sort: updated_desc | name_asc | name_desc。',
    '不要解释，不要输出多余文本，只输出 JSON。',
  ].join('\n');
}

function buildUserPrompt(query: string, options: PeopleIntentOptions): string {
  return `OPTIONS=${JSON.stringify(options)}\nQUERY=${query}\n只输出 JSON：`;
}

function buildFewshotMessages(options: PeopleIntentOptions) {
  return FEWSHOTS.flatMap(({ query, answer }) => [
    { role: 'user' as const, content: buildUserPrompt(query, options) },
    { role: 'assistant' as const, content: JSON.stringify(answer) },
  ]);
}

function validateLLMResponse(raw: unknown, options: PeopleIntentOptions): PeopleQueryStruct | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const sort: PeopleQueryStruct['sort'] =
    data.sort === 'updated_desc' || data.sort === 'name_asc' || data.sort === 'name_desc'
      ? data.sort
      : 'updated_desc';

  const company =
    typeof data.company === 'string' && options.companies.includes(data.company) ? data.company : null;

  const honorCandidate =
    typeof data.honor === 'string'
      ? data.honor
      : Array.isArray(data.honor) && data.honor.length > 0
      ? String(data.honor[0])
      : null;
  const honor =
    honorCandidate && options.honors.includes(honorCandidate)
      ? honorCandidate
      : null;

  const rawCerts = Array.isArray(data.certificates)
    ? data.certificates
    : typeof data.certificates === 'string'
    ? [data.certificates]
    : [];

  const certificates = rawCerts
    .filter((name): name is string => typeof name === 'string')
    .filter((name) => options.certificates.includes(name));

  return {
    company,
    certificates: certificates.length ? certificates : null,
    honor,
    sort,
  };
}

export async function extractPeopleIntent(
  query: string,
  options: PeopleIntentOptions,
): Promise<PeopleQueryStruct> {
  return runIntentExtractor<PeopleQueryStruct>({
    systemPrompt: buildSystemPrompt(),
    userPrompt: buildUserPrompt(query, options),
    fewshots: buildFewshotMessages(options),
    validate: (raw) => validateLLMResponse(raw, options),
    fallback: () => ruleExtract(query, options),
  });
}
