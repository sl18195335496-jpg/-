import React, { useState } from 'react';
import { Eye, MapPin } from 'lucide-react';
import { resolveScenicSlot, SCENIC_VISUAL_SLOTS } from '../data/assets';
import { SafeImage } from './SafeImage';

interface ScenicVisualGalleryProps {
  compact?: boolean;
  filterIds?: string[];
  title?: string;
  subtitle?: string;
}

export const ScenicVisualGallery: React.FC<ScenicVisualGalleryProps> = ({
  compact = false,
  filterIds,
  title = '景区八大独立视觉展位',
  subtitle = '每个景点使用独立素材槽位，不重复复用同一张溶洞图；取得官方授权实拍后即可直接替换。',
}) => {
  const slots = filterIds
    ? SCENIC_VISUAL_SLOTS.filter((s) => filterIds.includes(s.id))
    : SCENIC_VISUAL_SLOTS;

  const [selectedId, setSelectedId] = useState(slots[0]?.id || SCENIC_VISUAL_SLOTS[0].id);
  const active = slots.find((s) => s.id === selectedId) || slots[0];
  const resolved = resolveScenicSlot(active);

  if (!active) return null;

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-white/12">
        <div>
          <p className="text-xs tracking-[0.18em] text-[#D6B067] mb-1.5">
            SCENIC SLOTS · 独立素材管理
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FBF6EA]">
            {title}
          </h2>
          {!compact && (
            <p className="mt-2 text-xs sm:text-sm text-[#D7CFC0]/72 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        <span className="text-[11px] font-mono-tabular text-[#D7CFC0]/55 shrink-0">
          {slots.length} 个独立景点槽位
        </span>
      </div>

      {/* Horizontal selector strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {slots.map((slot) => {
          const isSelected = slot.id === active.id;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => setSelectedId(slot.id)}
              className={`px-3.5 py-2 text-xs border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#C8A15A] bg-[#C8A15A] text-[#08151C] font-semibold'
                  : 'border-white/16 text-[#E2DACB]/78 hover:border-[#C8A15A]/55'
              }`}
            >
              {slot.title}
            </button>
          );
        })}
      </div>

      {/* Featured active scenic slot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch border border-white/12 bg-[#091820]/70 p-4 sm:p-5">
        <div className="lg:col-span-7 relative overflow-hidden bg-[#061116]">
          <SafeImage
            src={resolved.url}
            alt={active.alt}
            showCaption={false}
            className="w-full h-[240px] sm:h-[340px]"
            imgClassName="w-full h-full object-cover"
          />
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 text-[11px] font-medium border ${
              resolved.isAuthorizedReal
                ? 'bg-[#1F6B5E]/90 border-[#7CD0C7]/50 text-[#F2FBF9]'
                : 'bg-[#08151C]/86 border-[#D6B067]/40 text-[#E8CFA0]'
            }`}
          >
            {resolved.badgeText}
          </span>
          <span className="absolute bottom-3 right-3 px-2 py-0.5 text-[10px] font-mono-tabular bg-black/65 text-[#F3EDE2]/75">
            SLOT: {active.id}
          </span>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-5 py-1">
          <div className="space-y-3">
            <p className="text-xs text-[#D6B067] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>{active.category}</span>
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FBF6EA]">
              {active.title}
            </h3>
            <p className="text-sm text-[#DDD4C4]/85 leading-[1.85]">
              {active.description}
            </p>
          </div>

          <div className="pt-4 border-t border-white/12 space-y-2.5 text-xs">
            <p className="text-[#B8DFDA] inline-flex items-start gap-2 leading-relaxed">
              <Eye className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                <strong>观察重点：</strong>
                {active.observationFocus}
              </span>
            </p>
            <p className="text-[#D7CFC0]/72 leading-relaxed">{active.onSiteTip}</p>
          </div>
        </div>
      </div>

      {/* Clean thumbnail overview grid */}
      {!compact && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {slots.map((slot) => {
            const img = resolveScenicSlot(slot);
            const activeItem = slot.id === active.id;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSelectedId(slot.id)}
                className={`text-left border overflow-hidden transition-colors cursor-pointer bg-[#091820]/60 ${
                  activeItem ? 'border-[#C8A15A]' : 'border-white/12 hover:border-white/30'
                }`}
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <SafeImage
                    src={img.url}
                    alt={slot.alt}
                    showCaption={false}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[9px] bg-black/70 text-[#E8CFA0]">
                    {img.isAuthorizedReal ? '实拍' : '示意图'}
                  </span>
                </div>
                <p className="px-2.5 py-2 text-xs font-medium text-[#F3EDE2] truncate">
                  {slot.title}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
