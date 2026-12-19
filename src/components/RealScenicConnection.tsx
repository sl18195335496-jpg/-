import React from 'react';
import { Compass, Eye, ShieldAlert } from 'lucide-react';
import { REAL_SCENIC_NOTES } from '../data/realScenicAndHidden';
import type { ChapterId } from '../types/game';

interface RealScenicConnectionProps {
  chapter: ChapterId;
  variant?: 'paper' | 'geo' | 'dark';
  accentColor?: string;
}

export const RealScenicConnection: React.FC<RealScenicConnectionProps> = ({
  chapter,
  variant = 'dark',
  accentColor = '#C8A15A',
}) => {
  const note = REAL_SCENIC_NOTES[chapter];
  const isLight = variant === 'paper' || variant === 'geo';

  const borderCls = isLight ? 'border-[#1E1B18]/16' : 'border-white/14';
  const mutedCls = isLight ? 'text-[#1E1B18]/60' : 'text-[#E2ECF2]/60';
  const bodyCls = isLight ? 'text-[#1E1B18]/82' : 'text-[#E2ECF2]/84';

  return (
    <section className={`mt-12 pt-8 border-t ${borderCls}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs mb-2" style={{ color: accentColor }}>
        <Compass className="w-3.5 h-3.5" />
        <span className="font-semibold tracking-wider">{note.heading}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-5">
        <div>
          <p className={`text-[11px] mb-1.5 ${mutedCls}`}>对应现实景观 / 文化场景</p>
          <p className={`text-sm font-medium leading-relaxed ${bodyCls}`}>
            {note.realLandscape}
          </p>
        </div>

        <div>
          <p className={`text-[11px] mb-1.5 ${mutedCls}`}>实地知识对照</p>
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            {note.knowledgeFocus}
          </p>
        </div>

        <div>
          <p className={`text-[11px] mb-1.5 inline-flex items-center gap-1 ${mutedCls}`}>
            <Eye className="w-3 h-3" />
            <span>游览观察建议</span>
          </p>
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            {note.observationTip}
          </p>
        </div>
      </div>

      <p className={`mt-5 text-[11px] flex items-start gap-1.5 leading-relaxed ${mutedCls}`}>
        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accentColor }} />
        <span>{note.honestyNote}</span>
      </p>
    </section>
  );
};
