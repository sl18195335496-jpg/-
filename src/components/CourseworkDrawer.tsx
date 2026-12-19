import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import {
  LanguageMode,
  PROMO_AND_UPGRADE_IDEAS,
  PURE_VOICEOVER_EN,
  PURE_VOICEOVER_ZH,
  TOUR_CHAPTERS,
} from '../data/tourScript';

interface CourseworkDrawerProps {
  open: boolean;
  language: LanguageMode;
  currentTime: number;
  onClose: () => void;
  onJumpToTime: (sec: number) => void;
}

export const CourseworkDrawer: React.FC<CourseworkDrawerProps> = ({
  open,
  language,
  currentTime,
  onClose,
  onJumpToTime,
}) => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  if (!open) return null;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSection(key);
      window.setTimeout(() => {
        setCopiedSection((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coursework-drawer-title"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-2xl flex-col border-l border-white/15 bg-[#0D121A] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2
              id="coursework-drawer-title"
              className="font-display text-lg font-semibold text-stone-50"
            >
              {language === 'en'
                ? 'Bilingual Scripts & Promotion Ideas'
                : '中英双语旁白脚本与宣传升级建议'}
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              {language === 'en'
                ? 'Ziquejie & Meishan Dragon Palace · 60s Bilingual VR Tour'
                : '紫鹊界—梅山龙宫 双秘境VR智慧旅游讲解 · 60秒实景双语版'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭脚本抽屉"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-stone-300 transition-colors hover:border-white/30 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          {/* 1. Chinese Voiceover Script */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-stone-100">
                  01. 中文旁白配音文本（可直接复制进配音工具）
                </h3>
                <p className="text-xs text-stone-400">
                  开篇留白 2.2 秒风声鸟鸣后切入人声
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('zh', PURE_VOICEOVER_ZH)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#151C27] px-3 py-1.5 text-xs font-medium text-stone-200 transition-colors hover:border-[#C8A26A] hover:text-white whitespace-nowrap shrink-0"
              >
                {copiedSection === 'zh' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#DFBE8C]" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>复制中文旁白</span>
                  </>
                )}
              </button>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#121822] p-4 text-sm leading-7 text-stone-200 whitespace-pre-line">
              {PURE_VOICEOVER_ZH}
            </div>
          </section>

          {/* 2. English Promotional Voiceover Script */}
          <section className="space-y-3 border-t border-white/10 pt-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-stone-100">
                  02. English Voiceover Script (International Tourism Promo)
                </h3>
                <p className="text-xs text-stone-400">
                  Natural National Geographic documentary cadence synchronized to 60s
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('en', PURE_VOICEOVER_EN)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#151C27] px-3 py-1.5 text-xs font-medium text-stone-200 transition-colors hover:border-[#C8A26A] hover:text-white whitespace-nowrap shrink-0"
              >
                {copiedSection === 'en' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#DFBE8C]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy English</span>
                  </>
                )}
              </button>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#121822] p-4 text-xs leading-6 text-stone-300 whitespace-pre-line">
              {PURE_VOICEOVER_EN}
            </div>
          </section>

          {/* 3. Promotional & Experience Ideas */}
          <section className="space-y-3 border-t border-white/10 pt-6">
            <div>
              <h3 className="text-sm font-semibold text-stone-100">
                03. 文旅宣发与体验升级建议（Ideas for Next Step）
              </h3>
              <p className="text-xs text-stone-400">
                让“真实讲解宣传 + VR漫游感”更出彩的 3 个落地方向
              </p>
            </div>
            <div className="space-y-3">
              {PROMO_AND_UPGRADE_IDEAS.map((idea) => (
                <div
                  key={idea.title.en}
                  className="rounded-lg border border-white/10 bg-[#121822] p-4"
                >
                  <p className="text-xs font-semibold text-[#DFBE8C]">
                    {language === 'en' ? idea.title.en : idea.title.zh}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-300">
                    {language === 'en' ? idea.detail.en : idea.detail.zh}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Bilingual 60s Storyboard Jump Table */}
          <section className="space-y-3 border-t border-white/10 pt-6">
            <h3 className="text-sm font-semibold text-stone-100">
              04. 60秒双语分镜导览表（点击跳转对应场景）
            </h3>
            <div className="overflow-hidden rounded-lg border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151C27] text-stone-400">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">时段</th>
                    <th className="px-3.5 py-2.5 font-medium">章节 / Chapter</th>
                    <th className="px-3.5 py-2.5 font-medium">海拔坐标</th>
                    <th className="px-3.5 py-2.5 font-medium text-right">定位</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 bg-[#121822]">
                  {TOUR_CHAPTERS.map((ch) => {
                    const isCurrent =
                      currentTime >= ch.startSec &&
                      (currentTime < ch.endSec ||
                        (ch.index === TOUR_CHAPTERS.length &&
                          currentTime >= ch.startSec));
                    return (
                      <tr
                        key={ch.id}
                        className={isCurrent ? 'bg-[#1B2330]' : 'hover:bg-[#161D28]'}
                      >
                        <td className="px-3.5 py-3 font-mono-tabular text-stone-300 whitespace-nowrap">
                          {ch.timeRangeLabel}
                        </td>
                        <td className="px-3.5 py-3 text-stone-100">
                          <div className="font-medium">
                            {ch.shortLabel.zh} · {ch.shortLabel.en}
                          </div>
                          <div className="mt-0.5 text-[11px] text-stone-400">
                            {language === 'en'
                              ? ch.cameraDescription.en
                              : ch.cameraDescription.zh}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 font-mono-tabular text-stone-300 whitespace-nowrap">
                          {ch.elevationLabel}
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToTime(ch.startSec + 0.1);
                              onClose();
                            }}
                            className="rounded border border-white/15 px-2.5 py-1 text-xs text-[#DFBE8C] transition-colors hover:border-[#C8A26A] hover:text-white"
                          >
                            {language === 'en' ? 'Go' : '跳转'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
