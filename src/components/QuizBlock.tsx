import React from 'react';
import { BookOpen, CheckCircle2, XCircle } from 'lucide-react';
import type { AudienceMode, QuizQuestion } from '../types/game';

interface QuizBlockProps {
  question: QuizQuestion;
  audienceMode: AudienceMode;
  answered?: { selectedIndex: number; correct: boolean };
  onAnswer: (question: QuizQuestion, selectedIndex: number) => void;
  variant?: 'paper' | 'geo' | 'dark';
  accentColor?: string;
}

export const QuizBlock: React.FC<QuizBlockProps> = ({
  question,
  audienceMode,
  answered,
  onAnswer,
  variant = 'dark',
  accentColor = '#C8A15A',
}) => {
  const isLight = variant === 'paper' || variant === 'geo';

  const containerCls =
    variant === 'geo'
      ? 'border-t border-b border-[#1C2426]/16 py-7 text-[#1C2426]'
      : variant === 'paper'
      ? 'border-t border-b border-[#1E1B18]/14 py-7 text-[#1E1B18]'
      : 'border-t border-b border-white/14 py-7 text-[#F3EDE2]';

  const mutedCls =
    variant === 'geo'
      ? 'text-[#1C2426]/60'
      : variant === 'paper'
      ? 'text-[#1E1B18]/60'
      : 'text-[#F3EDE2]/60';

  const getOptionCls = (idx: number) => {
    const base =
      'w-full text-left px-4 py-3.5 min-h-[48px] border text-sm leading-relaxed transition-colors cursor-pointer flex items-center justify-between gap-3';
    if (!answered) {
      return isLight
        ? `${base} border-[#1C2426]/16 bg-white/55 hover:border-[#2B6E73] hover:bg-white`
        : `${base} border-white/16 bg-transparent hover:border-white/45 hover:bg-white/[0.04]`;
    }
    if (idx === question.correctIndex) {
      return isLight
        ? `${base} border-[#2B6E73] bg-[#2B6E73]/10 text-[#154043] font-semibold`
        : `${base} border-[#58A8A0] bg-[#58A8A0]/14 text-[#E3F7F5] font-semibold`;
    }
    if (idx === answered.selectedIndex && !answered.correct) {
      return isLight
        ? `${base} border-[#B33A2E] bg-[#B33A2E]/8 text-[#7C2218]`
        : `${base} border-[#D96B5E] bg-[#D96B5E]/12 text-[#FBE2DF]`;
    }
    return isLight
      ? `${base} border-[#1C2426]/10 opacity-45`
      : `${base} border-white/10 opacity-45`;
  };

  return (
    <div className={containerCls}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <span className={mutedCls}>
          知识验证 · 答对 +{question.points} 分
        </span>
        {audienceMode === 'child' && !answered && (
          <span style={{ color: accentColor }} className="font-medium">
            亲子提示：{question.childHint}
          </span>
        )}
      </div>

      <h4 className="font-display text-lg sm:text-xl font-semibold leading-snug mb-5">
        {question.question}
      </h4>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {question.options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            disabled={Boolean(answered)}
            onClick={() => onAnswer(question, idx)}
            className={getOptionCls(idx)}
          >
            <span>
              {String.fromCharCode(65 + idx)}. {opt}
            </span>
            {answered && idx === question.correctIndex && (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {answered && idx === answered.selectedIndex && !answered.correct && (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
          </button>
        ))}
      </div>

      {answered && (
        <div className="mt-5 pt-4 border-t border-current/12 text-sm leading-relaxed space-y-2 animate-chapter">
          <div className="flex items-center gap-2 font-semibold">
            {answered.correct ? (
              <>
                <CheckCircle2
                  className={`w-4 h-4 ${isLight ? 'text-[#2B6E73]' : 'text-[#58A8A0]'}`}
                />
                <span>回答正确，已收录该条知识线索。</span>
              </>
            ) : (
              <>
                <XCircle
                  className={`w-4 h-4 ${isLight ? 'text-[#B33A2E]' : 'text-[#E07A6B]'}`}
                />
                <span>正确答案：{String.fromCharCode(65 + question.correctIndex)}。</span>
              </>
            )}
          </div>
          <p className="opacity-85">{question.explanation}</p>
          <p className={`text-xs flex items-center gap-1.5 pt-1 ${mutedCls}`}>
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>来源：{question.source}</span>
          </p>
        </div>
      )}
    </div>
  );
};
