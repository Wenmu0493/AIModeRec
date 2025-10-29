import { runIntentExtractor } from '@/lib/search/ai/templateAISearch';
import { SearchCategory, DefaultCategory, AllCategory } from './categories';
const CATEGORY_KEYWORDS: Record<SearchCategory, string[]> = {
    people: ['人', '人员'],
}

function ruleFallback(query: string): SearchCategory[] {
    const text = query.trim().toLowerCase();
    const matched = Object.entries(CATEGORY_KEYWORDS)
        .filter(([, words]) => words.some((word) => text.includes(word.toLowerCase())))
        .map(([category]) => category as SearchCategory);
    if (matched.length === 0) return [DefaultCategory];
    return matched;
}

function validateCategories(raw: unknown): SearchCategory[] | null {
  if (!raw || typeof raw !== 'object') return null;
  const list: unknown[] = Array.isArray((raw as any).categories) ? (raw as any).categories : [];
  const cleaned = list.filter((x): x is SearchCategory => AllCategory.includes(x as SearchCategory));
  return cleaned.length ? cleaned : null;
}

export async function extractCategoryIntent(query: string): Promise<SearchCategory[]> {
    return runIntentExtractor<SearchCategory[]>({
        systemPrompt: [
        '你是搜索类别分类器。',
        `合法类别: ${AllCategory.join(', ')}`,
        '输出 JSON: { "categories": string[] }，只允许使用合法类别。',
        ].join('\n'),
        userPrompt: `QUERY=${query}\n只输出 JSON：`,
        validate: validateCategories,
        fallback: () => ruleFallback(query),
    });
}