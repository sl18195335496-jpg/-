import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  FileText,
  Gift,
  Lock,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import { COOP_REWARD_CONCEPTS, HIDDEN_MISSIONS } from '../data/realScenicAndHidden';
import type { ChapterId, GameProgressState } from '../types/game';
import { renderPosterDataUrl, renderPreTourTaskCardDataUrl } from '../utils/posterCanvas';
import {
  generateRealQrDataUrl,
  getShareableProjectUrl,
  loadImageElement,
} from '../utils/qrCodeUtil';
import { getExplorerRank } from '../utils/storage';
import { SealEmblem } from './SealEmblem';

interface ArchiveAndPosterViewProps {
  progress: GameProgressState;
  onUpdateName: (name: string) => void;
  onEnterChapter: (id: ChapterId) => void;
  onResetProgress: () => void;
}

export const ArchiveAndPosterView: React.FC<ArchiveAndPosterViewProps> = ({
  progress,
  onUpdateName,
  onEnterChapter,
  onResetProgress,
}) => {
  const [posterUrl, setPosterUrl] = useState<string>('');
  const [taskCardUrl, setTaskCardUrl] = useState<string>('');
  const [activeCardTab, setActiveCardTab] = useState<'poster' | 'task'>('poster');
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const unlockedScroll = progress.collectedSeals.length >= 5;
  const hiddenCount = progress.hiddenTasksFound.length;
  const rank = getExplorerRank(progress.collectedSeals.length, progress.score, hiddenCount);

  useEffect(() => {
    let cancelled = false;
    const url = getShareableProjectUrl();
    setShareUrl(url);
    generateRealQrDataUrl(url)
      .then((qrDataUrl) => (qrDataUrl ? loadImageElement(qrDataUrl) : null))
      .then((qrImg) => {
        if (cancelled) return;
        setPosterUrl(renderPosterDataUrl(progress, qrImg));
        setTaskCardUrl(renderPreTourTaskCardDataUrl(progress, qrImg));
      });
    return () => {
      cancelled = true;
    };
  }, [progress]);

  const handleDownloadPoster = () => {
    if (!posterUrl) return;
    const link = document.createElement('a');
    link.href = posterUrl;
    link.download = `梅山龙宫寻龙纪_探秘海报_${progress.explorerName || '调查员'}.png`;
    link.click();
  };

  const handleDownloadTaskCard = () => {
    if (!taskCardUrl) return;
    const link = document.createElement('a');
    link.href = taskCardUrl;
    link.download = `梅山龙宫寻龙纪_游前任务卡_${progress.explorerName || '调查员'}.png`;
    link.click();
  };

  const handleCopySummary = () => {
    const hiddenSuffix = hiddenCount > 0 ? `，并发现 ${hiddenCount}/3 枚隐藏彩蛋印记` : '';
    const linkSuffix = shareUrl ? ` 体验地址：${shareUrl}` : '';
    const text = `我在《梅山龙宫·寻龙纪》数字探秘中获得「${rank}」称号，累计积分 ${progress.score}，已集齐 ${progress.collectedSeals.length}/5 枚主线印记${hiddenSuffix}！${linkSuffix}`;
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <div className="bg-archive-ink text-[#F6EFE2] min-h-[calc(100vh-56px)] py-12 sm:py-16 pb-24 md:pb-20 animate-chapter">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
        {/* Digital Passport Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10 border-b border-[#D6B067]/22">
          <div>
            <p className="text-xs tracking-[0.26em] text-[#D6B067] mb-3">
              DIGITAL PASSPORT · 梅山龙宫探秘护照
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#FBF6EA]">
              {unlockedScroll ? '我的梅山探秘护照 · 已启封' : '我的梅山探秘护照'}
            </h1>
            <p className="mt-3 text-sm text-[#D7CFC0]/76">
              称号：<span className="text-[#D6B067]">{rank}</span>
              <span className="mx-3 opacity-30">·</span>
              <span className="font-mono-tabular">积分 {progress.score}</span>
              <span className="mx-3 opacity-30">·</span>
              <span className="font-mono-tabular">主印记 {progress.collectedSeals.length} / 5</span>
              <span className="mx-3 opacity-30">·</span>
              <span className="font-mono-tabular">彩蛋印 {hiddenCount} / {HIDDEN_MISSIONS.length}</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 shrink-0">
            <div>
              <label htmlFor="explorer-name" className="block text-[11px] text-[#D7CFC0]/55 mb-1.5">
                游客昵称 / 护照署名
              </label>
              <input
                id="explorer-name"
                type="text"
                maxLength={12}
                value={progress.explorerName}
                onChange={(e) => onUpdateName(e.target.value)}
                placeholder="输入昵称"
                className="h-10 px-3 bg-transparent border border-[#D6B067]/35 text-sm text-[#FBF6EA] focus:outline-none focus:border-[#D6B067]"
              />
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-10 px-4 border border-white/18 text-xs text-[#D7CFC0]/68 hover:text-[#FBF6EA] cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重置</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="h-10 px-3 bg-[#B33A2E] text-white text-xs font-semibold cursor-pointer"
                >
                  确认清空
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-10 px-3 border border-white/20 text-xs cursor-pointer"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Passport Spread */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left: Switchable Downloadable Poster PNG / Pre-Tour Task Card PNG */}
          <div className="lg:col-span-5 space-y-5">
            <div className="grid grid-cols-2 border border-[#D6B067]/30 bg-[#14120F]">
              <button
                type="button"
                onClick={() => setActiveCardTab('poster')}
                className={`py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  activeCardTab === 'poster'
                    ? 'bg-[#D6B067] text-[#0D0C0B] font-semibold'
                    : 'text-[#D7CFC0]/72 hover:text-[#FBF6EA]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>纪念海报</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveCardTab('task')}
                className={`py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  activeCardTab === 'task'
                    ? 'bg-[#D6B067] text-[#0D0C0B] font-semibold'
                    : 'text-[#D7CFC0]/72 hover:text-[#FBF6EA]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>游前任务卡</span>
              </button>
            </div>

            <div className="border border-[#D6B067]/38 bg-[#14120F] p-3">
              {activeCardTab === 'poster' ? (
                posterUrl ? (
                  <img
                    src={posterUrl}
                    alt="梅山龙宫寻龙纪纪念海报"
                    className="w-full h-auto block"
                  />
                ) : (
                  <div className="aspect-[900/1320] flex items-center justify-center text-xs text-[#D7CFC0]/50">
                    正在生成探秘海报…
                  </div>
                )
              ) : taskCardUrl ? (
                <img
                  src={taskCardUrl}
                  alt="梅山龙宫寻龙纪游前探索任务卡"
                  className="w-full h-auto block"
                />
              ) : (
                <div className="aspect-[900/1280] flex items-center justify-center text-xs text-[#D7CFC0]/50">
                  正在生成游前任务卡…
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {activeCardTab === 'poster' ? (
                <button
                  type="button"
                  onClick={handleDownloadPoster}
                  disabled={!posterUrl}
                  className="flex-1 py-3.5 min-h-[46px] bg-[#D6B067] text-[#0D0C0B] text-xs font-semibold tracking-wide hover:bg-[#E1BF7A] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>下载探秘海报 PNG</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadTaskCard}
                  disabled={!taskCardUrl}
                  className="flex-1 py-3.5 min-h-[46px] bg-[#D6B067] text-[#0D0C0B] text-xs font-semibold tracking-wide hover:bg-[#E1BF7A] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>下载任务卡 PNG</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopySummary}
                className="flex-1 py-3.5 min-h-[46px] border border-[#D6B067]/40 text-[#F6EFE2] text-xs font-medium hover:bg-white/[0.06] cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {copied ? <Check className="w-4 h-4 text-[#58A8A0]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? '已复制' : '复制分享文案'}</span>
              </button>
            </div>

            <p className="text-[11px] text-[#D7CFC0]/52 leading-relaxed">
              {shareUrl
                ? `海报与任务卡中的二维码为真实可扫描二维码，指向当前体验地址：${shareUrl}`
                : '当前环境无公网域名，二维码位置已诚实标注为“待配置正式域名”占位框。'}
              {progress.preTourTaskCardSavedAt &&
                ` · 游前任务卡保存时间：${progress.preTourTaskCardSavedAt}`}
            </p>
          </div>

          {/* Right: 5-Chapter Status List + 5 Main Seals + 3 Hidden Seals + Scroll + Coop Rewards */}
          <div className="lg:col-span-7 space-y-12">
            {/* Five-chapter completion status ledger */}
            <div>
              <p className="text-xs tracking-[0.2em] text-[#D6B067] mb-4 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>五章探索完成状态</span>
              </p>
              <div className="divide-y divide-white/10 border-t border-b border-white/10">
                {CHAPTERS.map((ch) => {
                  const earned = progress.collectedSeals.includes(ch.id);
                  const tasksCount = (progress.completedChapterTasks[ch.id] || []).length;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onEnterChapter(ch.id)}
                      className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] px-2 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {earned ? (
                          <CheckCircle2 className="w-4 h-4 text-[#58A8A0] shrink-0" />
                        ) : (
                          <span className="w-4 h-4 border border-white/25 inline-block shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#FBF6EA] truncate">
                            {ch.numberLabel} · {ch.title}
                          </p>
                          <p className="text-[11px] text-[#D7CFC0]/55 mt-0.5">
                            {ch.sealName} · 已完成 {tasksCount} 项记录
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] whitespace-nowrap shrink-0 ${
                          earned ? 'text-[#58A8A0]' : 'text-[#D6B067]'
                        }`}
                      >
                        {earned ? '已集齐 · 回顾' : '待探索 · 前往'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Five Main Seals */}
            <div>
              <p className="text-xs tracking-[0.2em] text-[#D6B067] mb-5">
                五枚数字探索主印记
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-4 pb-8 border-b border-white/12">
                {CHAPTERS.map((ch) => {
                  const earned = progress.collectedSeals.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onEnterChapter(ch.id)}
                      className="text-center flex flex-col items-center gap-2.5 cursor-pointer group py-2"
                    >
                      <SealEmblem
                        chars={ch.sealChars}
                        color={ch.sealColorHex}
                        earned={earned}
                        size="md"
                        animated={earned}
                      />
                      <span className="font-display text-xs text-[#FBF6EA] group-hover:text-[#D6B067] transition-colors">
                        {ch.sealName}
                      </span>
                      <span className="text-[10px] text-[#D7CFC0]/50">
                        {earned ? '已藏' : '待启'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Three Hidden Seals */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <p className="text-xs tracking-[0.2em] text-[#D6B067] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>三枚隐藏探索彩蛋印记</span>
                </p>
                <span className="font-mono-tabular text-[11px] text-[#D7CFC0]/55">
                  已发现 {hiddenCount} / {HIDDEN_MISSIONS.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-8 border-b border-white/12">
                {HIDDEN_MISSIONS.map((m) => {
                  const found = progress.hiddenTasksFound.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onEnterChapter(m.chapter)}
                      className="text-left flex items-start gap-3 py-2 cursor-pointer group"
                    >
                      <SealEmblem
                        chars={m.sealChars}
                        color={m.color}
                        earned={found}
                        size="sm"
                        animated={found}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-xs font-semibold text-[#FBF6EA] group-hover:text-[#D6B067] transition-colors">
                          {m.title}
                        </p>
                        <p className="text-[11px] text-[#D7CFC0]/58 mt-1 leading-relaxed">
                          {found ? m.description : m.hint}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pb-8 border-b border-white/12">
              <div className="flex items-center gap-2 text-[#D6B067]">
                {unlockedScroll ? <Award className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <h2 className="font-display text-xl font-semibold text-[#FBF6EA]">
                  《龙宫秘卷》寄语
                </h2>
              </div>
              <p className="text-sm text-[#EDE4D3]/82 leading-[1.9]">
                {unlockedScroll
                  ? '你已集齐五份探索档案与五枚印记，既读懂了古梅山与宋代建县的史料脉络，也看清了喀斯特水岩作用的科学实相与地方非遗的人文温度。'
                  : `尚余 ${5 - progress.collectedSeals.length} 枚探索印记即可解锁完整寄语。每一枚未开启的印记都可点击上方对应篆章前往。`}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-[#FBF6EA] inline-flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#D6B067]" />
                  <span>探索积分兑换区</span>
                </h3>
                <span className="text-[11px] text-[#D6B067]/90">
                  待景区合作的运营方案
                </span>
              </div>
              <p className="text-xs text-[#D7CFC0]/62 leading-relaxed">
                以下文创纪念与门票权益仅为智慧文旅规划思路示意，<strong>当前不构成任何实际可兑换商品、价格或优惠承诺</strong>，落地须以景区官方授权及合作为准。
              </p>
              <div className="divide-y divide-white/10 border-t border-b border-white/10">
                {COOP_REWARD_CONCEPTS.map((item) => (
                  <div key={item.id} className="py-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-[#FBF6EA]">{item.title}</span>
                      <span className="text-xs font-mono-tabular text-[#D6B067]/90 shrink-0">
                        {item.needText}
                      </span>
                    </div>
                    <p className="text-xs text-[#D7CFC0]/68 leading-relaxed">{item.desc}</p>
                    <p className="text-[11px] text-[#D7CFC0]/45">合作状态：{item.status}</p>
                  </div>
                ))}
              </div>
            </div>

            {progress.collectedClues.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs tracking-[0.18em] text-[#D6B067]">
                  已收录知识线索 ({progress.collectedClues.length})
                </h3>
                <p className="text-xs text-[#D7CFC0]/72 leading-[2]">
                  {progress.collectedClues.join(' · ')}
                </p>
              </div>
            )}

            <p className="text-[11px] text-[#D7CFC0]/45 leading-relaxed">
              原创设定声明：《梅山寻龙图》、AI龙灵与印记剧情均为本项目原创虚构设定，非真实历史记录。
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
