import { GoogleGenAI } from '@google/genai';
import { CURATED_KNOWLEDGE_BASE } from '../src/data/knowledgeBase';
import type { AudienceMode, KnowledgeFactType } from '../src/types/game';

export interface DragonSpiritResponse {
  answer: string;
  grounded: boolean;
  sources: Array<{ title: string; source: string; factType: KnowledgeFactType }>;
}

function getAiClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      '当前未配置服务端 AI 密钥，请先切换为“已审核知识库（本地秒查）”模式体验；如需启用实时 AI 讲解，请在 Settings > Secrets 中配置 GEMINI_API_KEY。'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function askDragonSpirit(
  question: string,
  audience: AudienceMode
): Promise<DragonSpiritResponse> {
  const ai = getAiClient();

  const kbJson = CURATED_KNOWLEDGE_BASE.map((item) => ({
    id: item.id,
    title: item.title,
    factType: item.factType,
    content: audience === 'child' ? item.childExplanation : item.youthExplanation,
    source: item.source,
    disclaimer: item.disclaimer || '',
  }));

  const audienceGuide =
    audience === 'child'
      ? '请用温柔、生动、容易理解的儿童口吻回答（适合6-12岁亲子阅读），避免晦涩专业术语堆砌，控制在120字以内。'
      : '请用雅致、克制、有文化与科学深度的青年导览口吻回答，区分史实、地质科学与民间传说，控制在180字以内。';

  const systemInstruction = `你是《梅山龙宫·寻龙纪》中的原创虚构导览角色“AI龙灵”。
必须严格遵守以下事实底线：
1. 你只能依据下方提供的《已审核知识库》JSON回答问题，绝不允许编造任何未记载的历史、票价、开放时间、优惠政策、数据或神话依据。
2. 如果用户问题在知识库中找不到明确依据，必须将 grounded 设为 false，并在 answer 中明确说明：“当前已审核的梅山龙宫知识库中暂无这条资料，我不能为你编造答案。你可以尝试询问古梅山历史、宋代开梅山、喀斯特成因、地下河、龙宫奇观或梅山文化。”
3. 严禁把《梅山寻龙图》、AI龙灵或探索印记说成真实历史；严禁把“哪吒出世”“玉皇天宫”等景观的自然成因解释成神话事件。
4. ${audienceGuide}`;

  const prompt = `【已审核知识库】
${JSON.stringify(kbJson, null, 2)}

【游客提问】
${question.trim()}

请严格基于上述知识库回答，返回指定 JSON 结构，并在 matchedIds 中填入实际引用的知识条目 id。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          grounded: { type: 'boolean' },
          matchedIds: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['answer', 'grounded', 'matchedIds'],
      },
    },
  });

  const rawText = interaction.output_text?.trim() || '';
  if (!rawText) {
    throw new Error('AI 龙灵暂未返回有效内容，请稍后重试或切换本地知识库检索。');
  }

  const parsed = JSON.parse(rawText) as {
    answer?: string;
    grounded?: boolean;
    matchedIds?: string[];
  };

  const idSet = new Set(Array.isArray(parsed.matchedIds) ? parsed.matchedIds : []);
  const sources = CURATED_KNOWLEDGE_BASE.filter((entry) => idSet.has(entry.id)).map((entry) => ({
    title: entry.title,
    source: entry.source,
    factType: entry.factType,
  }));

  return {
    answer:
      parsed.answer ||
      '当前已审核的梅山龙宫知识库中暂无这条资料，我不能为你编造答案。',
    grounded: Boolean(parsed.grounded),
    sources,
  };
}
