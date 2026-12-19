import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Layers,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../data/assets';
import { CHAPTER_4_LANDSCAPES, PRE_TOUR_TASKS } from '../data/chapters';
import type { GameProgressState } from '../types/game';
import { renderPreTourTaskCardDataUrl } from '../utils/posterCanvas';
import {
  generateRealQrDataUrl,
  getShareableProjectUrl,
  loadImageElement,
} from '../utils/qrCodeUtil';
import { PanoramicCavernViewer } from './PanoramicCavernViewer';
import { SafeImage } from './SafeImage';
import { ScenicVisualGallery } from './ScenicVisualGallery';

interface SmartTechLabProps {
  initialTab?: 'ar' | 'vr' | 'journey' | 'gallery';
  progress: GameProgressState;
  onGenerateTaskCard: () => void;
  onOpenSpirit: (prompt?: string) => void;
  onOpenArchive?: () => void;
}

const AR_FUTURE_MODULES = [
  {
    title: '景观图卡识别',
    status: '待接入 WebAR / 识别库',
    desc: '预留实景图卡与洞内标识牌识别接口，扫码后可自动定位对应地质条目。',
  },
  {
    title: '龙宫景观信息叠加',
    status: '当前提供线框原型',
    desc: '在景点轮廓上叠加地质成因、高度、形成年代（仅采用审核确认数据）的轻量化标签。',
  },
  {
    title: '钟乳石形成动画',
    status: '当前提供 SVG 示意',
    desc: '展示含碳酸氢钙水滴渗流、二氧化碳逸出与碳酸钙缓慢沉积的科普动态过程。',
  },
  {
    title: '数字纪念印记',
    status: '已与探秘护照联动',
    desc: '未来可在指定安全打卡区核销AR任务，自动向探秘护照盖上实地纪念篆章。',
  },
];

export const SmartTechLab: React.FC<SmartTechLabProps> = ({
  initialTab = 'ar',
  progress,
  onGenerateTaskCard,
  onOpenSpirit,
  onOpenArchive,
}) => {
  const [tab, setTab] = useState<'ar' | 'vr' | 'journey' | 'gallery'>(initialTab);

  // AR concept demo states
  const [selectedCardId, setSelectedCardId] = useState(CHAPTER_4_LANDSCAPES[0].id);
  const [scanActive, setScanActive] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [dripStep, setDripStep] = useState(0);

  // Pre-tour task card live PNG preview
  const [taskCardUrl, setTaskCardUrl] = useState<string>('');
  const [shareUrlLabel, setShareUrlLabel] = useState<string | null>(null);

  const activeArCard =
    CHAPTER_4_LANDSCAPES.find((c) => c.id === selectedCardId) || CHAPTER_4_LANDSCAPES[0];

  const triggerDemoScan = () => {
    setScanActive(true);
    window.setTimeout(() => setScanActive(false), 2600);
  };

  useEffect(() => {
    if (tab !== 'ar') return;
    const timer = window.setInterval(() => {
      setDripStep((s) => (s + 1) % 4);
    }, 1100);
    return () => window.clearInterval(timer);
  }, [tab]);

  useEffect(() => {
    if (tab !== 'journey') return;
    let cancelled = false;
    const url = getShareableProjectUrl();
    setShareUrlLabel(url);
    generateRealQrDataUrl(url)
      .then((qrDataUrl) => (qrDataUrl ? loadImageElement(qrDataUrl) : null))
      .then((qrImg) => {
        if (!cancelled) {
          setTaskCardUrl(renderPreTourTaskCardDataUrl(progress, qrImg));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab, progress]);

  const handleDownloadTaskCard = () => {
    if (!taskCardUrl) return;
    const link = document.createElement('a');
    link.href = taskCardUrl;
    link.download = `梅山龙宫_游前探索任务卡_${progress.explorerName || '调查员'}.png`;
    link.click();
  };

  return (
    <div className="bg-palace-home text-[#F3EDE2] min-h-[calc(100vh-56px)] py-10 sm:py-14 pb-24 md:pb-16 animate-chapter">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-8 border-b border-[#F3EDE2]/12">
          <p className="text-xs tracking-[0.14em] text-[#D6B067] mb-2">
            诚实技术说明 · 明确区分“已实现”与“概念演示”
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#FBF6EA]">
            智慧文旅体验与运营指引
          </h1>
          <p className="mt-3 text-sm text-[#D7CFC0]/82 max-w-2xl leading-relaxed">
            本页面集中展示 AR 主题图卡可扩展演示、Three.js 360° 球面全景探洞、八大独立景点素材槽位，以及可真实下载的“游前探索任务卡”。未接入景区官方实拍或摄像头识别的能力均明确标注真实状态。
          </p>

          {/* Segmented tabs */}
          <div className="mt-6 inline-flex flex-wrap gap-1.5 p-1 rounded-md bg-[#0B222C] border border-[#F3EDE2]/14">
            <button
              type="button"
              onClick={() => setTab('ar')}
              className={`px-4 py-2 min-h-[40px] rounded-sm text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'ar'
                  ? 'bg-[#C8A15A] text-[#091A22] font-semibold'
                  : 'text-[#F3EDE2]/78 hover:text-[#F3EDE2]'
              }`}
            >
              AR 主题图卡（概念演示）
            </button>
            <button
              type="button"
              onClick={() => setTab('vr')}
              className={`px-4 py-2 min-h-[40px] rounded-sm text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'vr'
                  ? 'bg-[#C8A15A] text-[#091A22] font-semibold'
                  : 'text-[#F3EDE2]/78 hover:text-[#F3EDE2]'
              }`}
            >
              VR 360° 球面全景
            </button>
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`px-4 py-2 min-h-[40px] rounded-sm text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'gallery'
                  ? 'bg-[#C8A15A] text-[#091A22] font-semibold'
                  : 'text-[#F3EDE2]/78 hover:text-[#F3EDE2]'
              }`}
            >
              八大独立景点展位
            </button>
            <button
              type="button"
              onClick={() => setTab('journey')}
              className={`px-4 py-2 min-h-[40px] rounded-sm text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'journey'
                  ? 'bg-[#C8A15A] text-[#091A22] font-semibold'
                  : 'text-[#F3EDE2]/78 hover:text-[#F3EDE2]'
              }`}
            >
              游前 / 游中 / 游后任务卡
            </button>
          </div>
        </div>

        {/* Status matrix */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs border-b border-[#F3EDE2]/10 pb-6">
          <div className="p-4 rounded-md bg-[#0B222C]/70 border border-[#58A8A0]/30">
            <p className="text-[#58A8A0] font-semibold mb-1">AI 龙灵知识助手 · 健康探测已接入</p>
            <p className="text-[#D7CFC0]/78 leading-relaxed">
              打开 AI 龙灵时自动探测服务端模型密钥状态，支持本地审核知识库与服务端实时讲解诚实切换。
            </p>
          </div>
          <div className="p-4 rounded-md bg-[#0B222C]/70 border border-[#C8A15A]/30">
            <p className="text-[#D6B067] font-semibold mb-1">AR 主题图卡 · 可扩展概念演示</p>
            <p className="text-[#D7CFC0]/78 leading-relaxed">
              未接入摄像头实景识别，已预留图卡识别、信息叠加、形成动画与数字印记四大扩展模块。
            </p>
          </div>
          <div className="p-4 rounded-md bg-[#0B222C]/70 border border-[#58A8A0]/30">
            <p className="text-[#58A8A0] font-semibold mb-1">VR 360° 全景 · Three.js 球面渲染</p>
            <p className="text-[#D7CFC0]/78 leading-relaxed">
              已实现真正可拖拽环顾、缩放与 3D 热点投影的球面全景查看器，待替换景区官方实拍全景图。
            </p>
          </div>
        </div>

        {/* AR Tab */}
        {tab === 'ar' && (
          <section className="mt-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 relative rounded-sm overflow-hidden border border-[#C8A15A]/30 bg-[#0A1318] min-h-[340px]">
                <SafeImage
                  src={GENERATED_ASSETS.ch4CaveFormations.url}
                  alt="AR主题图卡演示底图"
                  showCaption={false}
                  className="w-full h-full min-h-[340px]"
                  imgClassName="w-full h-full object-cover opacity-82"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071A24]/90 via-transparent to-[#071A24]/45" />

                {showOverlay && (
                  <svg
                    viewBox="0 0 400 260"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <path
                      d="M40 190 Q120 70 200 130 T360 80"
                      fill="none"
                      stroke="#D6B067"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                      strokeOpacity="0.85"
                    />
                    <rect
                      x="110"
                      y="48"
                      width="180"
                      height="150"
                      fill="none"
                      stroke="#58A8A0"
                      strokeOpacity="0.7"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M110 68 V48 H130 M270 48 H290 V68 M110 178 V198 H130 M270 198 H290 V178"
                      fill="none"
                      stroke="#FBF6EA"
                      strokeWidth="2"
                    />
                    <circle cx="200" cy="123" r="24" fill="none" stroke="#D6B067" strokeOpacity="0.8" />
                  </svg>
                )}

                {scanActive && (
                  <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-[#58A8A0]/45 to-transparent animate-scan-sweep pointer-events-none" />
                )}

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-sm bg-[#071A24]/85 text-[#D6B067] border border-[#D6B067]/35">
                    概念演示 · 未接入摄像头真实识别
                  </span>
                  <span className="px-2.5 py-1 rounded-sm bg-[#071A24]/85 text-[#F3EDE2]/80">
                    当前图卡：{activeArCard.name}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={triggerDemoScan}
                    className="px-4 py-2 min-h-[38px] rounded-md bg-[#C8A15A] text-[#091A22] text-xs font-semibold hover:bg-[#D8B672] cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{scanActive ? '正在演示图卡扫描…' : '模拟扫描主题图卡'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOverlay((v) => !v)}
                    className="px-3.5 py-2 min-h-[38px] rounded-md bg-[#071A24]/85 border border-white/25 text-xs text-[#F3EDE2] hover:bg-white/10 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showOverlay ? '隐藏龙纹线框' : '显示龙纹线框'}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-sm border border-[#F3EDE2]/14 bg-[#0B222C]/75 p-6 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs text-[#D6B067] mb-2">选择演示图卡</p>
                  <div className="flex flex-wrap gap-2 mb-5">
                    {CHAPTER_4_LANDSCAPES.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setSelectedCardId(card.id)}
                        className={`px-3 py-1.5 rounded-md text-xs border cursor-pointer transition-colors ${
                          card.id === selectedCardId
                            ? 'bg-[#D6B067] text-[#091A22] border-[#D6B067] font-semibold'
                            : 'border-white/18 text-[#F3EDE2]/80 hover:border-[#D6B067]/50'
                        }`}
                      >
                        {card.name}
                      </button>
                    ))}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#FBF6EA]">
                    {activeArCard.name}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#D7CFC0]/85 leading-relaxed">
                    <strong>文化意象：</strong>
                    {activeArCard.culturalMetaphor}
                  </p>
                  <p className="mt-2 text-sm text-[#BFE8E4] leading-relaxed">
                    <strong>地质真相：</strong>
                    {activeArCard.geologyTruth}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSpirit(`${activeArCard.name}是怎么形成的？`)}
                  className="w-full py-2.5 min-h-[42px] rounded-md border border-[#58A8A0]/45 text-xs font-medium text-[#D6F6F3] hover:bg-[#58A8A0]/15 cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>让 AI 龙灵深入讲解此景观</span>
                </button>
              </div>
            </div>

            {/* Extensible AR roadmap + lightweight stalactite drip SVG schematic */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-3">
                <p className="text-xs tracking-[0.14em] text-[#D6B067] inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>可扩展 AR 能力架构（概念规划）</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {AR_FUTURE_MODULES.map((mod) => (
                    <div
                      key={mod.title}
                      className="rounded-sm border border-white/12 bg-[#0B222C]/65 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-base font-semibold text-[#FBF6EA]">
                          {mod.title}
                        </h4>
                        <span className="text-[10px] text-[#D6B067] shrink-0">
                          {mod.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#D7CFC0]/76 leading-relaxed">{mod.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-sm border border-[#58A8A0]/30 bg-[#071A24]/90 p-5 space-y-3">
                <p className="text-xs text-[#58A8A0] font-semibold">
                  钟乳石形成动画（简易原理示意）
                </p>
                <svg viewBox="0 0 240 160" className="w-full h-36 bg-[#06131A] border border-white/10">
                  <path d="M0 24 Q60 36 120 26 T240 30 L240 0 L0 0 Z" fill="#2A3A40" />
                  <path
                    d={`M112 26 L120 ${46 + dripStep * 8} L128 26 Z`}
                    fill="#C9A86A"
                  />
                  <circle
                    cx="120"
                    cy={56 + dripStep * 20}
                    r="3.2"
                    fill="#58C4BC"
                    opacity={dripStep === 3 ? 0.2 : 0.9}
                  />
                  <path
                    d={`M104 142 L120 ${126 - dripStep * 6} L136 142 Z`}
                    fill="#B7985D"
                  />
                  <rect x="0" y="142" width="240" height="18" fill="#1F2D32" />
                </svg>
                <p className="text-[11px] text-[#D7CFC0]/72 leading-relaxed">
                  步骤 {dripStep + 1} / 4：
                  {dripStep === 0 && '含二氧化碳的雨水渗入灰岩裂隙溶解碳酸钙。'}
                  {dripStep === 1 && '水滴悬于洞顶，二氧化碳逸出，碳酸钙析出。'}
                  {dripStep === 2 && '滴落至地面溅散沉积，自下而上生长为石笋。'}
                  {dripStep === 3 && '漫长岁月里上下相连，最终形成壮观石柱。'}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* VR Tab — Real Three.js Spherical 360° Panorama */}
        {tab === 'vr' && (
          <section className="mt-8 space-y-5">
            <PanoramicCavernViewer />

            <div className="rounded-sm border border-white/12 bg-[#0B222C]/65 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-sm text-[#D7CFC0]/82 leading-relaxed">
                <p className="font-semibold text-[#FBF6EA] mb-1">
                  景区真实全景素材接入说明
                </p>
                <p className="text-xs">
                  当前已使用 Three.js WebGL 球面全景引擎渲染真实 360° 可拖拽、缩放与投影热点空间；后续取得梅山龙宫景区官方授权的 2:1 等距柱状（Equirectangular）实拍全景图后，只需传入 <code className="text-[#58A8A0]">officialPanoramaUrl</code> 即可无缝切换为真实实景 VR 探洞。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('gallery')}
                className="px-4 py-2.5 min-h-[40px] border border-[#C8A15A]/45 text-xs text-[#E6C782] hover:bg-[#C8A15A]/15 cursor-pointer whitespace-nowrap shrink-0"
              >
                查看八大独立景点展位
              </button>
            </div>
          </section>
        )}

        {/* Independent 8 Scenic Visual Slots Tab */}
        {tab === 'gallery' && (
          <section className="mt-8">
            <ScenicVisualGallery />
          </section>
        )}

        {/* Pre / In / Post tour operational journey + Real Downloadable Task Card */}
        {tab === 'journey' && (
          <section className="mt-8 space-y-8">
            <div className="rounded-sm border border-[#58A8A0]/35 bg-[#0C2629]/75 p-5 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#58A8A0] shrink-0 mt-0.5" />
              <div className="text-sm text-[#E0F2EF] leading-relaxed">
                <p className="font-semibold">游中数字互动安全原则</p>
                <p className="text-xs mt-1 text-[#C5E5DF]">
                  梅山龙宫溶洞内部湿滑、台阶多且光照较弱，游船段亦需保持平衡。请仅在<strong>游客中心、洞口广场或指定安全休息区</strong>掏出手机互动，切勿在行走或乘船途中边走边看屏幕。
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-sm border border-white/14 bg-[#0B222C]/75 p-6">
                <p className="text-xs text-[#D6B067] mb-1">环节一 · 游前预热</p>
                <h3 className="font-display text-xl font-semibold text-[#FBF6EA]">
                  购票扫码 · 提前知脉络
                </h3>
                <p className="mt-2.5 text-sm text-[#D7CFC0]/82 leading-relaxed">
                  游客购票后扫码进入 H5，先完成第一章与第二章，提前理解宋代开梅山和喀斯特成因，生成个人探索任务卡。
                </p>
              </div>
              <div className="rounded-sm border border-white/14 bg-[#0B222C]/75 p-6">
                <p className="text-xs text-[#58A8A0] mb-1">环节二 · 游中探索</p>
                <h3 className="font-display text-xl font-semibold text-[#FBF6EA]">
                  看真景观 · 安全区打卡
                </h3>
                <p className="mt-2.5 text-sm text-[#D7CFC0]/82 leading-relaxed">
                  入洞前牢记观察任务，在洞内专注欣赏真实溶洞与地下河景观；出洞或在休息区时完成互动记录与 AI 提问。
                </p>
              </div>
              <div className="rounded-sm border border-white/14 bg-[#0B222C]/75 p-6">
                <p className="text-xs text-[#C59348] mb-1">环节三 · 游后传播</p>
                <h3 className="font-display text-xl font-semibold text-[#FBF6EA]">
                  归档海报 · 二次种草
                </h3>
                <p className="mt-2.5 text-sm text-[#D7CFC0]/82 leading-relaxed">
                  生成个人探秘护照、五枚印记卡与高清分享海报，附带真实可扫描访问二维码。权益兑换券属运营概念设计，须官方授权方可落地。
                </p>
              </div>
            </div>

            <div className="rounded-sm border border-[#C8A15A]/28 bg-[#122026]/80 p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/12">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#FBF6EA]">
                    个人游前探索任务卡（可查看并下载 PNG）
                  </h3>
                  <p className="text-xs text-[#D7CFC0]/65 mt-1">
                    {progress.preTourTaskCardSavedAt
                      ? `已保存于 ${progress.preTourTaskCardSavedAt} · 可随时下载或前往探秘护照查看`
                      : '点击“生成并保存任务卡”可将当前探索进度与二维码归档至探秘护照'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onGenerateTaskCard}
                    className="px-4 py-2.5 min-h-[40px] rounded-md bg-[#C8A15A] text-[#091A22] text-xs font-semibold hover:bg-[#D8B672] cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {progress.preTourTaskCardGenerated ? '更新保存时间戳' : '生成并保存任务卡'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTaskCard}
                    disabled={!taskCardUrl}
                    className="px-4 py-2.5 min-h-[40px] rounded-md border border-[#58A8A0]/55 text-xs font-medium text-[#D6F6F3] hover:bg-[#58A8A0]/15 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>下载任务卡 PNG</span>
                  </button>
                  {onOpenArchive && (
                    <button
                      type="button"
                      onClick={onOpenArchive}
                      className="px-4 py-2.5 min-h-[40px] rounded-md border border-white/20 text-xs text-[#F3EDE2] hover:bg-white/10 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>查看探秘护照</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PRE_TOUR_TASKS.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-md border border-white/12 bg-white/[0.03] p-4 space-y-1.5"
                    >
                      <p className="text-xs text-[#D6B067]">
                        对应第 {t.chapter} 章 · {t.locationTip}
                      </p>
                      <p className="text-sm text-[#F3EDE2] leading-relaxed">{t.taskTitle}</p>
                      <p className="text-[11px] text-[#9BC9C4]">{t.safetyNote}</p>
                    </div>
                  ))}
                  {shareUrlLabel ? (
                    <p className="sm:col-span-2 text-[11px] text-[#D7CFC0]/55">
                      任务卡二维码真实指向当前访问地址：{shareUrlLabel}
                    </p>
                  ) : (
                    <p className="sm:col-span-2 text-[11px] text-[#D7CFC0]/55">
                      当前环境暂无公网链接，二维码位置将显示“待配置正式域名”占位框。
                    </p>
                  )}
                </div>

                <div className="lg:col-span-5">
                  <div className="border border-[#D6B067]/35 bg-[#14120F] p-2.5 max-w-xs mx-auto">
                    {taskCardUrl ? (
                      <img
                        src={taskCardUrl}
                        alt="梅山龙宫游前探索任务卡预览"
                        className="w-full h-auto block"
                      />
                    ) : (
                      <div className="aspect-[900/1280] flex items-center justify-center text-xs text-[#D7CFC0]/50">
                        正在生成任务卡预览…
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
