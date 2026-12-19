import type {
  CreatorContentCategory,
  CreatorProfileRecord,
  VisitorProfileRecord,
  VisitorSegmentName,
} from '../types/workbench';
import {
  classifyVisitorSegment,
  splitInterestTags,
  type ClassifiedVisitorProfile,
} from './demandAnalytics';

export const CREATOR_CONTENT_CATEGORIES: CreatorContentCategory[] = [
  '旅游攻略',
  '自然摄影',
  '地质科普',
  '亲子旅游',
  '地方文化',
  '综合文旅',
];

export interface ScoredCreatorItem {
  creator: CreatorProfileRecord;
  contentCategory: CreatorContentCategory;
  tagList: string[];
  evaluable: boolean;
  pendingReason?: string;
  matchScore: number | null; // null => 待评估
  breakdown: {
    audienceScore: number | null; // 40%
    topicScore: number | null; // 30%
    engagementScore: number | null; // 20%
    reliabilityScore: number | null; // 10%
  };
  recommendationReason: string;
  suitableContent: string;
  targetSegmentLabel: string;
}

export interface ContentAlignmentItem {
  topic: string;
  visitorDemandCount: number;
  creatorSupplyCount: number;
  alignmentStatus: '高契合主题' | '宣传盲区/游客高需求' | '宣传偏重/需核实需求';
  explanation: string;
}

export function classifyCreatorCategory(creator: CreatorProfileRecord): CreatorContentCategory {
  const combined = `${creator.content_tags} ${creator.creator_type}`.toLowerCase();

  if (/亲子|带娃|儿童|家庭/.test(combined)) return '亲子旅游';
  if (/地质|科普|成因|年轮|喀斯特|研学/.test(combined)) return '地质科普';
  if (/摄影|机位|运镜|倒影|光影|船拍|出片/.test(combined)) return '自然摄影';
  if (/文化|梅山|人文|历史|非遗|哪吒/.test(combined)) return '地方文化';
  if (/攻略|自驾|避坑|高铁|直达|慢游|微度假/.test(combined)) return '旅游攻略';
  return '综合文旅';
}

function tokenizeKeywords(text: string): string[] {
  const raw = String(text || '')
    .replace(/[，,、;；/|·\s]+/g, ' ')
    .trim();
  const baseTokens = raw ? raw.split(' ').filter((t) => t.length >= 2) : [];

  // Extract core domain concepts from Chinese phrases for realistic semantic intersection
  const domainConcepts = [
    '长沙',
    '长株潭',
    '湖南',
    '周边',
    '自驾',
    '高铁',
    '亲子',
    '带娃',
    '家庭',
    '中老年',
    '银发',
    '康养',
    '年轻',
    '情侣',
    '好友',
    '研学',
    '科普',
    '地质',
    '喀斯特',
    '溶洞',
    '地下河',
    '泛舟',
    '暗河',
    '恒温',
    '避寒',
    '防滑',
    '慢游',
    '氧吧',
    '拍照',
    '出片',
    '光影',
    '机位',
    '碧水莲宫',
    '钟乳石',
    '哪吒',
    '梅山',
    '文化',
  ];

  const extracted = new Set<string>(baseTokens);
  domainConcepts.forEach((kw) => {
    if (text.includes(kw)) extracted.add(kw);
  });
  return Array.from(extracted);
}

export function scoreCreatorsForSegment(
  creators: CreatorProfileRecord[],
  visitorProfiles: VisitorProfileRecord[],
  targetSegment: string, // '全部客群' or VisitorSegmentName
  overrides?: Record<string, VisitorSegmentName>
): ScoredCreatorItem[] {
  const classifiedVisitors: ClassifiedVisitorProfile[] = visitorProfiles.map((vp) => {
    const { segment, reasons } = classifyVisitorSegment(vp, 'balanced', overrides);
    return {
      ...vp,
      segment,
      matchedReasons: reasons,
      interestList: splitInterestTags(vp.interest_tags),
    };
  });

  const targetVisitors =
    targetSegment === '全部客群'
      ? classifiedVisitors
      : classifiedVisitors.filter((v) => v.segment === targetSegment);

  // Max weighted engagement across evaluable creators for 0-100 normalization
  const weightedEngagements = creators.map(
    (c) =>
      Number(c.average_likes || 0) +
      Number(c.average_comments || 0) * 3 +
      Number(c.average_shares || 0) * 5
  );
  const maxEng = Math.max(1, ...weightedEngagements);

  // Precompute target visitor tokens
  const visitorAudienceText = targetVisitors
    .map(
      (v) =>
        `${v.age_group} ${v.origin_city} ${v.travel_type} ${v.travel_companion} ${v.information_channel}`
    )
    .join(' ');
  const visitorAudienceTokens = tokenizeKeywords(visitorAudienceText);
  const visitorChannels = new Set(targetVisitors.map((v) => v.information_channel));

  const visitorTopicText = targetVisitors
    .map((v) => `${v.travel_purpose} ${v.interest_tags}`)
    .join(' ');
  const visitorTopicTokens = tokenizeKeywords(visitorTopicText);

  return creators
    .map((creator, idx) => {
      const contentCategory = classifyCreatorCategory(creator);
      const tagList = splitInterestTags(creator.content_tags);

      const missingCreatorFields =
        !creator.audience_profile?.trim() ||
        !creator.content_tags?.trim() ||
        Number(creator.follower_count || 0) <= 0 ||
        (Number(creator.average_likes || 0) === 0 &&
          Number(creator.average_comments || 0) === 0 &&
          Number(creator.average_shares || 0) === 0);

      if (targetVisitors.length === 0) {
        return {
          creator,
          contentCategory,
          tagList,
          evaluable: false,
          pendingReason: `待评估：目标客群「${targetSegment}」当前无足够游客画像样本`,
          matchScore: null,
          breakdown: {
            audienceScore: null,
            topicScore: null,
            engagementScore: null,
            reliabilityScore: null,
          },
          recommendationReason: '目标客群画像样本不足，暂无法完成客群对齐评分。',
          suitableContent: tagList.join('、') || creator.creator_type,
          targetSegmentLabel: targetSegment,
        };
      }

      if (missingCreatorFields) {
        return {
          creator,
          contentCategory,
          tagList,
          evaluable: false,
          pendingReason: '待评估：账号缺少受众画像、内容标签或基础互动/粉丝数据',
          matchScore: null,
          breakdown: {
            audienceScore: null,
            topicScore: null,
            engagementScore: null,
            reliabilityScore: null,
          },
          recommendationReason: '创作者关键字段数据不足，暂标记为待评估，不强行打分。',
          suitableContent: tagList.join('、') || creator.creator_type,
          targetSegmentLabel: targetSegment,
        };
      }

      // 1. 目标客群匹配度 (0-100, weight 40%)
      const creatorAudTokens = tokenizeKeywords(
        `${creator.audience_profile} ${creator.platform} ${creator.creator_type}`
      );
      const audHits = creatorAudTokens.filter((t) => visitorAudienceTokens.includes(t));
      const channelBonus = visitorChannels.has(creator.platform) ? 22 : 6;
      const audienceScore = Math.min(
        100,
        Math.round(
          (audHits.length / Math.max(2, Math.min(6, creatorAudTokens.length))) * 78 + channelBonus
        )
      );

      // 2. 内容主题匹配度 (0-100, weight 30%)
      const creatorTopicTokens = tokenizeKeywords(
        `${creator.content_tags} ${creator.creator_type}`
      );
      const topicHits = creatorTopicTokens.filter((t) => visitorTopicTokens.includes(t));
      const topicScore = Math.min(
        100,
        Math.round(
          (topicHits.length / Math.max(2, Math.min(6, creatorTopicTokens.length))) * 100
        )
      );

      // 3. 互动表现 (0-100, weight 20%)
      const engVal = weightedEngagements[idx];
      const engRatio =
        ((Number(creator.average_likes || 0) +
          Number(creator.average_comments || 0) * 3 +
          Number(creator.average_shares || 0) * 5) /
          Math.max(1000, Number(creator.follower_count || 1000))) *
        100;
      const engagementScore = Math.min(
        100,
        Math.round((engVal / maxEng) * 65 + Math.min(35, engRatio * 4.2))
      );

      // 4. 账号可靠性 (0-100, weight 10%)
      let baseTrust =
        creator.data_type === '真实公开数据'
          ? 92
          : creator.data_type === '公开报告数据'
          ? 88
          : creator.data_type === '问卷数据'
          ? 80
          : 58;
      if (!creator.account_url?.trim()) baseTrust -= 10;
      const reliabilityScore = Math.max(20, Math.min(100, baseTrust));

      const totalScore = Math.round(
        audienceScore * 0.4 +
          topicScore * 0.3 +
          engagementScore * 0.2 +
          reliabilityScore * 0.1
      );

      const reasonParts: string[] = [];
      if (audHits.length > 0) reasonParts.push(`受众画像重合词：${audHits.slice(0, 3).join('、')}`);
      if (topicHits.length > 0) reasonParts.push(`内容与需求契合：${topicHits.slice(0, 3).join('、')}`);
      if (visitorChannels.has(creator.platform)) reasonParts.push(`平台(${creator.platform})直达目标客群`);
      if (creator.data_type === '模拟数据') reasonParts.push('注：含模拟演示样本');

      return {
        creator,
        contentCategory,
        tagList,
        evaluable: true,
        matchScore: totalScore,
        breakdown: {
          audienceScore,
          topicScore,
          engagementScore,
          reliabilityScore,
        },
        recommendationReason:
          reasonParts.length > 0
            ? reasonParts.join('；')
            : `具备${contentCategory}垂类内容基础与稳定互动表现`,
        suitableContent:
          topicHits.length > 0
            ? `围绕「${topicHits.slice(0, 3).join(' + ')}」制作梅山龙宫实景攻略`
            : `结合「${tagList.slice(0, 2).join('、')}」切入溶洞体验推广`,
        targetSegmentLabel: targetSegment,
      };
    })
    .sort((a, b) => {
      if (a.evaluable && !b.evaluable) return -1;
      if (!a.evaluable && b.evaluable) return 1;
      return (b.matchScore ?? -1) - (a.matchScore ?? -1);
    });
}

export function analyzeContentDemandAlignment(
  creators: CreatorProfileRecord[],
  visitors: VisitorProfileRecord[]
): {
  themes: ContentAlignmentItem[];
  platformComparison: Array<{
    platform: string;
    visitorSharePct: number;
    creatorCount: number;
    gapNote: string;
  }>;
} {
  const themeBuckets: Array<{ topic: string; regex: RegExp }> = [
    { topic: '地下河泛舟与船游体验', regex: /地下河|泛舟|游船|暗河|船拍/ },
    { topic: '18℃恒温溶洞与冬季避寒', regex: /恒温|18℃|避寒|冬游|氧吧/ },
    { topic: '喀斯特地貌与地质科普研学', regex: /喀斯特|地质|科普|研学|成因|钟乳石|石笋|九层/ },
    { topic: '碧水莲宫倒影与光影打卡摄影', regex: /碧水莲宫|拍照|出片|光影|机位|倒影|暗调/ },
    { topic: '防滑平缓步道与康养慢游安全', regex: /防滑|平缓|老人|银发|康养|慢游/ },
    { topic: '交通直达与周边联游指南', regex: /自驾|高铁|接驳|紫鹊界|联票|避坑/ },
  ];

  const themes: ContentAlignmentItem[] = themeBuckets.map((b) => {
    const visitorDemandCount = visitors.filter((v) =>
      b.regex.test(`${v.travel_purpose} ${v.interest_tags} ${v.travel_type}`)
    ).length;
    const creatorSupplyCount = creators.filter((c) =>
      b.regex.test(`${c.content_tags} ${c.creator_type} ${c.audience_profile}`)
    ).length;

    let alignmentStatus: ContentAlignmentItem['alignmentStatus'] = '高契合主题';
    let explanation = '创作者内容标签与游客需求双向对齐。';

    if (visitorDemandCount >= 2 && creatorSupplyCount === 0) {
      alignmentStatus = '宣传盲区/游客高需求';
      explanation = `游客画像中有 ${visitorDemandCount} 条样本明确关注该方向，但当前入库创作者尚未重点覆盖，存在潜在内容错位。`;
    } else if (visitorDemandCount === 0 && creatorSupplyCount >= 1) {
      alignmentStatus = '宣传偏重/需核实需求';
      explanation = `创作者有 ${creatorSupplyCount} 个账号覆盖该主题，但当前游客画像样本直接提及较少，需结合更多问卷验证真实需求。`;
    } else if (visitorDemandCount > creatorSupplyCount) {
      alignmentStatus = '宣传盲区/游客高需求';
      explanation = `游客需求信号（${visitorDemandCount}条）高于创作者侧覆盖（${creatorSupplyCount}个），可作为重点内容补强方向。`;
    }

    return {
      topic: b.topic,
      visitorDemandCount,
      creatorSupplyCount,
      alignmentStatus,
      explanation,
    };
  });

  // Platform supply vs visitor information_channel alignment
  const allPlatforms = Array.from(
    new Set([
      ...creators.map((c) => c.platform),
      ...visitors.map((v) => v.information_channel),
    ])
  ).filter(Boolean);

  const totalVisitors = Math.max(1, visitors.length);
  const platformComparison = allPlatforms.map((platform) => {
    const vCount = visitors.filter((v) => v.information_channel === platform).length;
    const cCount = creators.filter((c) => c.platform === platform).length;
    const visitorSharePct = Math.round((vCount / totalVisitors) * 100);
    const gapNote =
      vCount > 0 && cCount === 0
        ? '游客重要获知渠道，但暂无对应达人入库'
        : vCount === 0 && cCount > 0
        ? '有达人储备，但尚未在问卷获知渠道中体现（受样本覆盖限制）'
        : '渠道与创作者配置均衡';
    return { platform, visitorSharePct, creatorCount: cCount, gapNote };
  });

  return { themes, platformComparison };
}
