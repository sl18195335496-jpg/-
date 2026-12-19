import type {
  DataOriginType,
  ScenicResourceProduct,
  TimeRangeOption,
  VisitorProfileRecord,
  VisitorReviewRecord,
  VisitorSegmentName,
} from '../types/workbench';
import { isDateInTimeRange } from './experienceAnalytics';

export const VISITOR_SEGMENTS: VisitorSegmentName[] = [
  '青年游客',
  '亲子家庭游客',
  '中老年游客',
  '文化探索型游客',
  '自然观光型游客',
  '其他待归类客群',
];

export const SCENIC_RESOURCE_PRODUCTS: ScenicResourceProduct[] = [
  '溶洞观光',
  '地下河景观',
  '喀斯特地貌',
  '地质科普',
  '自然摄影',
  '地方文化体验',
];

export type SegmentationMode = 'balanced' | 'purpose_first' | 'demographic_first';

export interface ClassifiedVisitorProfile extends VisitorProfileRecord {
  segment: VisitorSegmentName;
  matchedReasons: string[];
  interestList: string[];
}

export interface DemandFilterParams {
  timeRange: TimeRangeOption;
  segment: string; // '全部客群' or VisitorSegmentName
  channel: string; // '全部渠道' or channel
  excludeSimulated: boolean;
  segmentationMode: SegmentationMode;
  overrides?: Record<string, VisitorSegmentName>;
}

/**
 * Data-driven flexible visitor segmentation.
 * Never force-fits unmatching records into preset buckets; allows user mode switching & manual overrides.
 */
export function classifyVisitorSegment(
  profile: VisitorProfileRecord,
  mode: SegmentationMode = 'balanced',
  overrides?: Record<string, VisitorSegmentName>
): { segment: VisitorSegmentName; reasons: string[] } {
  if (overrides && overrides[profile.id]) {
    return { segment: overrides[profile.id], reasons: ['人工核准归类覆盖'] };
  }

  const text = `${profile.travel_purpose} ${profile.interest_tags} ${profile.travel_companion}`.toLowerCase();
  const age = profile.age_group;
  const comp = profile.travel_companion;

  const isFamily = comp.includes('亲子') || /亲子|带娃/.test(text);
  const isSenior = age.includes('51') || comp.includes('中老年') || /康养|银发|老年/.test(text);
  const isCulturalOrEdu =
    /科普|研学|文化|成因|地理|历史|哪吒|梅山/.test(text) || comp.includes('研学');
  const isYouth = age === '18-25岁' || age === '26-35岁' || comp.includes('年轻') || comp.includes('情侣');
  const isNatureSightseeing = /溶洞|奇观|光影|拍照|打卡|地下河|恒温|氧吧|景观/.test(text);

  if (mode === 'purpose_first') {
    if (isCulturalOrEdu) return { segment: '文化探索型游客', reasons: ['出游目的/标签偏重科普与文化'] };
    if (isFamily) return { segment: '亲子家庭游客', reasons: ['同行关系为亲子家庭'] };
    if (isSenior) return { segment: '中老年游客', reasons: ['年龄或康养偏好特征'] };
    if (isNatureSightseeing) return { segment: '自然观光型游客', reasons: ['标签侧重自然溶洞观光'] };
    if (isYouth) return { segment: '青年游客', reasons: ['18-35岁青年客群特征'] };
    return { segment: '其他待归类客群', reasons: ['样本字段未命中既有细分规则'] };
  }

  if (mode === 'demographic_first') {
    if (isFamily) return { segment: '亲子家庭游客', reasons: ['同行关系：亲子家庭'] };
    if (isSenior) return { segment: '中老年游客', reasons: ['年龄/同行：中老年康养'] };
    if (isYouth) return { segment: '青年游客', reasons: ['年龄段：18-35岁青年'] };
    if (isCulturalOrEdu) return { segment: '文化探索型游客', reasons: ['目的：研学/文化探索'] };
    if (isNatureSightseeing) return { segment: '自然观光型游客', reasons: ['兴趣：自然溶洞观光'] };
    return { segment: '其他待归类客群', reasons: ['样本字段未命中既有细分规则'] };
  }

  // 'balanced' default: respects distinct primary signals without forcing every record
  if (isFamily) {
    return { segment: '亲子家庭游客', reasons: ['同行关系为亲子家庭'] };
  }
  if (isSenior) {
    return { segment: '中老年游客', reasons: ['年龄段≥51岁或康养漫游偏好'] };
  }
  if (isCulturalOrEdu && (age === '18岁以下' || comp.includes('研学') || /科普|成因|梅山文化/.test(text))) {
    return { segment: '文化探索型游客', reasons: ['研学包车/地质科普/文化探索特征'] };
  }
  if (isYouth && /拍照|光影|打卡|好友|微度假|情侣/.test(text)) {
    return { segment: '青年游客', reasons: ['18-35岁青年社交与打卡出游特征'] };
  }
  if (isNatureSightseeing) {
    return { segment: '自然观光型游客', reasons: ['以溶洞/地下河自然景观体验为主'] };
  }
  return { segment: '其他待归类客群', reasons: ['样本属性跨界或暂未命中规则，保留独立观察'] };
}

export function splitInterestTags(raw: string): string[] {
  return String(raw || '')
    .split(/[,，、;；/|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function filterDemandSources(
  profiles: VisitorProfileRecord[],
  reviews: VisitorReviewRecord[],
  filters: DemandFilterParams
): {
  classifiedAllProfiles: ClassifiedVisitorProfile[];
  filteredProfiles: ClassifiedVisitorProfile[];
  filteredReviews: VisitorReviewRecord[];
} {
  const classifiedAllProfiles: ClassifiedVisitorProfile[] = profiles.map((p) => {
    const { segment, reasons } = classifyVisitorSegment(
      p,
      filters.segmentationMode,
      filters.overrides
    );
    return {
      ...p,
      segment,
      matchedReasons: reasons,
      interestList: splitInterestTags(p.interest_tags),
    };
  });

  const filteredProfiles = classifiedAllProfiles.filter((p) => {
    if (filters.excludeSimulated && p.data_type === '模拟数据') return false;
    if (!isDateInTimeRange(p.survey_time, filters.timeRange)) return false;
    if (filters.segment !== '全部客群' && p.segment !== filters.segment) return false;
    if (filters.channel !== '全部渠道' && p.information_channel !== filters.channel) return false;
    return true;
  });

  const filteredReviews = reviews.filter((r) => {
    if (filters.excludeSimulated && r.data_type === '模拟数据') return false;
    if (!isDateInTimeRange(r.review_time, filters.timeRange)) return false;
    return true;
  });

  return { classifiedAllProfiles, filteredProfiles, filteredReviews };
}

export interface DistributionStatItem {
  name: string;
  count: number;
  pct: number;
  avgSatisfaction: number;
}

export function buildFieldDistribution(
  profiles: ClassifiedVisitorProfile[],
  field:
    | 'age_group'
    | 'origin_city'
    | 'travel_type'
    | 'travel_companion'
    | 'travel_purpose'
    | 'information_channel'
): DistributionStatItem[] {
  const total = profiles.length;
  const map = new Map<string, { name: string; count: number; sumSat: number }>();

  profiles.forEach((p) => {
    const key = String(p[field] || '未填写').trim();
    const curr = map.get(key) || { name: key, count: 0, sumSat: 0 };
    curr.count += 1;
    curr.sumSat += Number(p.satisfaction || 0);
    map.set(key, curr);
  });

  return Array.from(map.values())
    .map((item) => ({
      name: item.name,
      count: item.count,
      pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
      avgSatisfaction: Number((item.sumSat / item.count).toFixed(2)),
    }))
    .sort((a, b) => b.count - a.count);
}

export function buildInterestPreferenceStats(
  profiles: ClassifiedVisitorProfile[]
): DistributionStatItem[] {
  const totalMentions = profiles.reduce((acc, p) => acc + p.interestList.length, 0);
  const map = new Map<string, { name: string; count: number; sumSat: number }>();

  profiles.forEach((p) => {
    p.interestList.forEach((tag) => {
      const curr = map.get(tag) || { name: tag, count: 0, sumSat: 0 };
      curr.count += 1;
      curr.sumSat += Number(p.satisfaction || 0);
      map.set(tag, curr);
    });
  });

  return Array.from(map.values())
    .map((item) => ({
      name: item.name,
      count: item.count,
      pct: totalMentions > 0 ? Math.round((item.count / totalMentions) * 100) : 0,
      avgSatisfaction: Number((item.sumSat / item.count).toFixed(2)),
    }))
    .sort((a, b) => b.count - a.count);
}

export function buildSegmentSatisfactionComparison(
  profiles: ClassifiedVisitorProfile[]
): Array<{
  segment: VisitorSegmentName;
  count: number;
  pct: number;
  avgSatisfaction: number;
  topInterests: string[];
  topChannels: string[];
  hasSimulated: boolean;
}> {
  const total = profiles.length;
  const groups = new Map<VisitorSegmentName, ClassifiedVisitorProfile[]>();

  profiles.forEach((p) => {
    const list = groups.get(p.segment) || [];
    list.push(p);
    groups.set(p.segment, list);
  });

  return Array.from(groups.entries())
    .map(([segment, items]) => {
      const avgSatisfaction = Number(
        (items.reduce((s, p) => s + Number(p.satisfaction || 0), 0) / items.length).toFixed(2)
      );
      const tagMap = new Map<string, number>();
      const chMap = new Map<string, number>();
      items.forEach((p) => {
        p.interestList.forEach((t) => tagMap.set(t, (tagMap.get(t) || 0) + 1));
        chMap.set(p.information_channel, (chMap.get(p.information_channel) || 0) + 1);
      });

      const topInterests = Array.from(tagMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map((e) => e[0]);
      const topChannels = Array.from(chMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map((e) => e[0]);

      return {
        segment,
        count: items.length,
        pct: total > 0 ? Math.round((items.length / total) * 100) : 0,
        avgSatisfaction,
        topInterests,
        topChannels,
        hasSimulated: items.some((p) => p.data_type === '模拟数据'),
      };
    })
    .sort((a, b) => b.count - a.count);
}

const RESOURCE_KEYWORDS: Record<ScenicResourceProduct, RegExp> = {
  溶洞观光: /溶洞|恒温|九层|碧水莲宫|平缓|氧吧|地下宫殿|步道|联票/,
  地下河景观: /地下河|泛舟|游船|暗河|船拍/,
  喀斯特地貌: /喀斯特|地貌|石笋|钟乳石|奇观/,
  地质科普: /科普|研学|成因|地理|年轮|课外/,
  自然摄影: /拍照|出片|机位|光影|倒影|打卡/,
  地方文化体验: /文化|梅山|哪吒|讲解|人文|龙宫/,
};

export interface ProductMatchingRow {
  segment: VisitorSegmentName;
  sampleCount: number;
  resourceScores: Record<ScenicResourceProduct, { matchCount: number; affinityPct: number }>;
  topResource: ScenicResourceProduct;
}

export function buildProductResourceMatching(
  profiles: ClassifiedVisitorProfile[],
  reviews: VisitorReviewRecord[]
): {
  matrix: ProductMatchingRow[];
  resourceTotals: Array<{
    resource: ScenicResourceProduct;
    profileDemandCount: number;
    reviewMentionCount: number;
    reviewNegativeCount: number;
    hasSimulated: boolean;
  }>;
} {
  const segMap = new Map<VisitorSegmentName, ClassifiedVisitorProfile[]>();
  profiles.forEach((p) => {
    const list = segMap.get(p.segment) || [];
    list.push(p);
    segMap.set(p.segment, list);
  });

  const matrix: ProductMatchingRow[] = Array.from(segMap.entries()).map(([segment, items]) => {
    const resourceScores = {} as Record<
      ScenicResourceProduct,
      { matchCount: number; affinityPct: number }
    >;
    let topResource: ScenicResourceProduct = '溶洞观光';
    let bestPct = -1;

    SCENIC_RESOURCE_PRODUCTS.forEach((res) => {
      const regex = RESOURCE_KEYWORDS[res];
      const matchCount = items.filter((p) =>
        regex.test(`${p.travel_purpose} ${p.interest_tags} ${p.travel_companion}`)
      ).length;
      const affinityPct = items.length > 0 ? Math.round((matchCount / items.length) * 100) : 0;
      resourceScores[res] = { matchCount, affinityPct };
      if (affinityPct > bestPct) {
        bestPct = affinityPct;
        topResource = res;
      }
    });

    return {
      segment,
      sampleCount: items.length,
      resourceScores,
      topResource,
    };
  });

  const resourceTotals = SCENIC_RESOURCE_PRODUCTS.map((resource) => {
    const regex = RESOURCE_KEYWORDS[resource];
    const matchedProfiles = profiles.filter((p) =>
      regex.test(`${p.travel_purpose} ${p.interest_tags}`)
    );
    const matchedReviews = reviews.filter((r) =>
      regex.test(`${r.review_content} ${r.experience_type} ${r.problem_tag}`)
    );
    const reviewNegativeCount = matchedReviews.filter(
      (r) => r.sentiment === '负面' || r.rating <= 3
    ).length;

    return {
      resource,
      profileDemandCount: matchedProfiles.length,
      reviewMentionCount: matchedReviews.length,
      reviewNegativeCount,
      hasSimulated:
        matchedProfiles.some((p) => p.data_type === '模拟数据') ||
        matchedReviews.some((r) => r.data_type === '模拟数据'),
    };
  });

  return { matrix, resourceTotals };
}

export interface DemandOpportunityCandidate {
  id: string;
  resource: ScenicResourceProduct;
  opportunityTitle: string;
  targetSegments: string[];
  demandSignalsCount: number;
  frictionReviewsCount: number;
  evidenceSummary: string;
  potentialConcept: string;
  relatedReviewIds: string[];
  relatedProfileIds: string[];
  epistemicStatus: '潜在机会（缺乏供给侧数据，待现场盘点核实）';
  hasSimulated: boolean;
}

export function buildDemandOpportunities(
  profiles: ClassifiedVisitorProfile[],
  reviews: VisitorReviewRecord[]
): DemandOpportunityCandidate[] {
  const candidates: Array<{
    id: string;
    resource: ScenicResourceProduct;
    title: string;
    profileRegex: RegExp;
    reviewRegex: RegExp;
    concept: string;
  }> = [
    {
      id: 'OPP-01',
      resource: '地下河景观',
      title: '地下河分时预约+亲子科普船班体验',
      profileRegex: /地下河|泛舟|亲子|恒温/,
      reviewRegex: /地下河|游船|等船|排队/,
      concept: '针对高关注度的地下河泛舟客群，若现场运力或分流允许，可探索预约时段包船与儿童轻量科普讲解融合产品。',
    },
    {
      id: 'OPP-02',
      resource: '地方文化体验',
      title: '无信号洞深区离线梅山文化语音叙事产品',
      profileRegex: /文化|梅山|哪吒|语音|讲解/,
      reviewRegex: /信号|语音讲解|哪吒|碧水莲宫/,
      concept: '针对关注梅山文化与讲解服务的游客，在核实洞内既有导览设施覆盖情况后，可评估蓝牙离线声景讲解包供给潜力。',
    },
    {
      id: 'OPP-03',
      resource: '自然摄影',
      title: '碧水莲宫暗调光影打卡指引与摄影友好动线',
      profileRegex: /拍照|出片|光影|机位|倒影/,
      reviewRegex: /碧水莲宫|射灯|光影|拍照/,
      concept: '面向青年与打卡型游客对倒影光影的高偏好，结合洞内照明改造核实是否存在低饱和打卡机位标牌优化空间。',
    },
    {
      id: 'OPP-04',
      resource: '地质科普',
      title: '喀斯特九层溶洞研学手册与主题路线包',
      profileRegex: /科普|研学|喀斯特|成因|地理/,
      reviewRegex: /研学|九层|讲解/,
      concept: '匹配研学包车与亲子科普群体对地质成因的兴趣，可在核实研学课程与导师排班后推出分级研学产品。',
    },
  ];

  return candidates
    .map((c) => {
      const matchedProfiles = profiles.filter((p) =>
        c.profileRegex.test(`${p.travel_purpose} ${p.interest_tags} ${p.travel_companion}`)
      );
      const matchedReviews = reviews.filter((r) =>
        c.reviewRegex.test(`${r.review_content} ${r.experience_type} ${r.problem_tag}`)
      );
      const frictionReviews = matchedReviews.filter(
        (r) => r.sentiment === '负面' || r.sentiment === '中性' || r.rating <= 4
      );
      const hasSimulated =
        matchedProfiles.some((p) => p.data_type === '模拟数据') ||
        matchedReviews.some((r) => r.data_type === '模拟数据');

      return {
        id: c.id,
        resource: c.resource,
        opportunityTitle: c.title,
        targetSegments: Array.from(new Set(matchedProfiles.map((p) => p.segment))),
        demandSignalsCount: matchedProfiles.length,
        frictionReviewsCount: frictionReviews.length,
        evidenceSummary: `画像命中 ${matchedProfiles.length} 条需求记录，评价库关联 ${matchedReviews.length} 条体验反馈（含摩擦/改进信号 ${frictionReviews.length} 条）。`,
        potentialConcept: c.concept,
        relatedReviewIds: matchedReviews.map((r) => r.id),
        relatedProfileIds: matchedProfiles.map((p) => p.id),
        epistemicStatus: '潜在机会（缺乏供给侧数据，待现场盘点核实）' as const,
        hasSimulated,
      };
    })
    .filter((o) => o.demandSignalsCount > 0 || o.frictionReviewsCount > 0)
    .sort(
      (a, b) =>
        b.demandSignalsCount +
        b.frictionReviewsCount -
        (a.demandSignalsCount + a.frictionReviewsCount)
    );
}

export function matchReviewsForSegment(
  segment: VisitorSegmentName,
  reviews: VisitorReviewRecord[]
): VisitorReviewRecord[] {
  const segRegexMap: Record<VisitorSegmentName, RegExp> = {
    青年游客: /出片|光影|碧水莲宫|小红书|抖音|射灯|联游/,
    亲子家庭游客: /孩子|带娃|亲子|游船|地下河|排队/,
    中老年游客: /老人|防滑|石阶|湿滑|踏步|接驳|电瓶车/,
    文化探索型游客: /研学|文化|哪吒|梅山|九层|讲解/,
    自然观光型游客: /溶洞|景观|地下河|碧水莲宫/,
    其他待归类客群: /./,
  };
  const regex = segRegexMap[segment];
  return reviews.filter((r) =>
    regex.test(`${r.review_content} ${r.experience_type} ${r.problem_tag}`)
  );
}

export function summarizeDataOrigins(
  profiles: VisitorProfileRecord[],
  reviews: VisitorReviewRecord[]
): Record<DataOriginType, number> {
  const counts: Record<DataOriginType, number> = {
    真实公开数据: 0,
    问卷数据: 0,
    公开报告数据: 0,
    模拟数据: 0,
  };
  profiles.forEach((p) => {
    counts[p.data_type] = (counts[p.data_type] || 0) + 1;
  });
  reviews.forEach((r) => {
    counts[r.data_type] = (counts[r.data_type] || 0) + 1;
  });
  return counts;
}
