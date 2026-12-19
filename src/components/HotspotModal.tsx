import React, { useEffect, useState } from 'react';
import { X, Play, ArrowRight } from 'lucide-react';
import { LanguageMode, TourHotspot } from '../data/tourScript';

interface HotspotModalProps {
  hotspot: TourHotspot | null;
  language: LanguageMode;
  wasPlayingBeforeOpen: boolean;
  onClose: (resumePlayback: boolean) => void;
}

export const HotspotModal: React.FC<HotspotModalProps> = ({
  hotspot,
  language,
  wasPlayingBeforeOpen,
  onClose,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [hotspot?.id]);

  if (!hotspot) return null;

  const showZh = language === 'zh' || language === 'bilingual';
  const showEn = language === 'en' || language === 'bilingual';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hotspot-modal-title"
      onClick={() => onClose(wasPlayingBeforeOpen)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-white/15 bg-[#111620] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 16:9 Photorealistic Documentary Visual */}
        <div className="relative h-56 w-full overflow-hidden bg-[#18202B] sm:h-64">
          {!imgError ? (
            <img
              src={hotspot.previewImage}
              alt={language === 'en' ? hotspot.title.en : hotspot.title.zh}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#18202B] text-stone-400">
              <span className="font-display text-lg">
                {language === 'en' ? hotspot.title.en : hotspot.title.zh}
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111620] via-black/30 to-transparent"
          />
          <button
            type="button"
            onClick={() => onClose(wasPlayingBeforeOpen)}
            aria-label={language === 'en' ? 'Close hotspot dialog' : '关闭科普弹窗'}
            className="absolute top-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/65 text-stone-200 transition-colors hover:bg-black/90 hover:text-white focus-visible:outline-2 focus-visible:outline-[#C8A26A]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-3.5 left-5 right-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#DFBE8C]">
              <span>
                {language === 'en' ? hotspot.tag.en : hotspot.tag.zh}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {language === 'en' ? 'Tour Paused' : '已自动暂缓漫游'}
              </span>
            </div>
            <h2
              id="hotspot-modal-title"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-stone-50"
            >
              {showZh && <span>{hotspot.title.zh}</span>}
              {showZh && showEn && (
                <span className="mx-2 text-base font-normal text-stone-400">
                  /
                </span>
              )}
              {showEn && (
                <span className={showZh ? 'text-lg font-medium text-stone-200' : ''}>
                  {hotspot.title.en}
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-stone-300">
              {showZh && hotspot.subtitle.zh}
              {showZh && showEn && ' · '}
              {showEn && hotspot.subtitle.en}
            </p>
          </div>
        </div>

        {/* Bilingual Documentary Copy & Facts */}
        <div className="space-y-4 p-5 sm:p-6">
          <div className="space-y-2 border-b border-white/10 pb-4">
            {showZh && (
              <p className="text-sm font-medium leading-relaxed text-stone-100">
                {hotspot.conciseCopy.zh}
              </p>
            )}
            {showEn && (
              <p className="text-xs leading-relaxed text-stone-300">
                {hotspot.conciseCopy.en}
              </p>
            )}
          </div>

          <div className="space-y-2">
            {showZh && (
              <p className="text-xs leading-relaxed text-stone-300">
                {hotspot.detailCopy.zh}
              </p>
            )}
            {showEn && (
              <p className="text-xs leading-relaxed text-stone-400">
                {hotspot.detailCopy.en}
              </p>
            )}
          </div>

          <dl className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
            {hotspot.facts.map((fact) => (
              <div key={fact.label.en}>
                <dt className="text-[11px] text-stone-400">
                  {language === 'en' ? fact.label.en : fact.label.zh}
                </dt>
                <dd className="mt-0.5 text-xs font-medium text-stone-100 font-mono-tabular">
                  {language === 'en' ? fact.value.en : fact.value.zh}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => onClose(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-stone-300 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap shrink-0"
            >
              {language === 'en' ? 'Stay Here' : '留在此处环视'}
            </button>
            <button
              type="button"
              onClick={() => onClose(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C8A26A] px-4 py-2 text-xs font-semibold text-[#11141B] transition-colors hover:bg-[#D6B47F] whitespace-nowrap shrink-0"
            >
              {wasPlayingBeforeOpen ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{language === 'en' ? 'Resume Tour' : '继续VR漫游'}</span>
                </>
              ) : (
                <>
                  <span>{language === 'en' ? 'Continue' : '关闭并继续'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
