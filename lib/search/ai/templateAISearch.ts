import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

let dashscopeClient: import('openai').default | null = null;

function hasDashscopeKey(): boolean {
  return Boolean(process.env.DASHSCOPE_API_KEY);
}

async function ensureDashscopeClient() {
  if (dashscopeClient) return dashscopeClient;
  if (!process.env.DASHSCOPE_API_KEY) {
    throw new Error('DASHSCOPE_API_KEY is not configured');
  }
  const { default: OpenAI } = await import('openai');
  dashscopeClient = new OpenAI({
    apiKey: process.env.DASHSCOPE_API_KEY,
    baseURL: process.env.ALI_BASE_URL ?? 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  });
  return dashscopeClient;
}

export type IntentEngineConfig<TReturn> = {
  systemPrompt: string;
  userPrompt: string;
  fewshots?: ChatCompletionMessageParam[];
  validate: (payload: unknown) => TReturn | null;
  fallback: () => TReturn;
  model?: string;
};

export async function runIntentExtractor<TReturn>(
  config: IntentEngineConfig<TReturn>,
): Promise<TReturn> {
  const { systemPrompt, userPrompt, fewshots = [], validate, fallback, model } = config;

  if (!hasDashscopeKey()) {
    return fallback();
  }

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...fewshots,
    { role: 'user', content: userPrompt },
  ];

  try {
    // Debug: inspect the prompt sent to the model
    // eslint-disable-next-line no-console
    console.log('[intent-engine] request', { model: model ?? process.env.ALI_MODEL ?? 'qwen-plus', messages });

    const client = await ensureDashscopeClient();
    const response = await client.chat.completions.create({
      model: model ?? process.env.ALI_MODEL ?? 'qwen-plus',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages,
    });

    const content = response.choices[0]?.message?.content ?? '{}';
    // Debug: inspect raw response from the model
    // eslint-disable-next-line no-console
    console.log('[intent-engine] response', content);

    const parsed = JSON.parse(content);
    const result = validate(parsed);
    return result ?? fallback();
  } catch {
    return fallback();
  }
}
